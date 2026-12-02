import { clamp, type Rgb, rgbToHex } from "./color";

export type Oklab = { L: number; a: number; b: number };

/** Цвет палитры: HEX и доля пикселей изображения (0…1). */
export type PaletteColor = { hex: string; share: number };

const linearize = (value: number) => {
  const channel = clamp(value, 0, 255) / 255;
  return channel <= 0.04045
    ? channel / 12.92
    : ((channel + 0.055) / 1.055) ** 2.4;
};

const delinearize = (value: number) => {
  const channel = clamp(value, 0, 1);
  return channel <= 0.0031308
    ? channel * 12.92
    : 1.055 * channel ** (1 / 2.4) - 0.055;
};

/** sRGB → OKLab: перцептивное пространство, в котором обычное расстояние
 *  хорошо совпадает с тем, насколько цвета различаются для глаза. */
export function rgbToOklab({ r, g, b }: Rgb): Oklab {
  const lr = linearize(r);
  const lg = linearize(g);
  const lb = linearize(b);

  const l = Math.cbrt(
    0.4122214708 * lr + 0.5363325363 * lg + 0.0514459929 * lb,
  );
  const m = Math.cbrt(
    0.2119034982 * lr + 0.6806995451 * lg + 0.1073969566 * lb,
  );
  const s = Math.cbrt(
    0.0883024619 * lr + 0.2817188376 * lg + 0.6299787005 * lb,
  );

  return {
    L: 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    a: 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    b: 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  };
}

/** OKLab → sRGB с отсечением каналов по диапазону 0…255. */
export function oklabToRgb({ L, a, b }: Oklab): Rgb {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;

  return {
    r: Math.round(
      delinearize(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s) * 255,
    ),
    g: Math.round(
      delinearize(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s) *
        255,
    ),
    b: Math.round(
      delinearize(-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s) * 255,
    ),
  };
}

const distanceSquared = (a: Oklab, b: Oklab) => {
  const dL = a.L - b.L;
  const da = a.a - b.a;
  const db = a.b - b.b;
  return dL * dL + da * da + db * db;
};

/** Детерминированный генератор — палитра одного и того же фото не «прыгает». */
function mulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

/** Инициализация k-means++: центры выбираются тем вероятнее, чем дальше они
 *  от уже выбранных, поэтому кластеры получаются равномернее. */
function chooseCenters(points: Oklab[], count: number, seed: number): Oklab[] {
  const random = mulberry32(seed);
  const centers: Oklab[] = [points[Math.floor(random() * points.length)]];

  while (centers.length < count) {
    const weights = points.map((point) => {
      let nearest = Infinity;
      for (const center of centers) {
        nearest = Math.min(nearest, distanceSquared(point, center));
      }
      return nearest;
    });
    const total = weights.reduce((sum, weight) => sum + weight, 0);

    if (total > 0) {
      let target = random() * total;
      let pick = points.length - 1;
      for (let index = 0; index < weights.length; index += 1) {
        target -= weights[index];
        if (target <= 0) {
          pick = index;
          break;
        }
      }
      centers.push(points[pick]);
    } else {
      centers.push(points[Math.floor(random() * points.length)]);
    }
  }

  return centers;
}

export type ExtractOptions = {
  iterations?: number;
  seed?: number;
};

/** Раскладывает пиксели на `count` доминирующих цветов (k-means в OKLab).
 *  Возвращает цвета по убыванию доли; доли в сумме дают 1. */
export function extractPalette(
  pixels: Rgb[],
  count: number,
  options: ExtractOptions = {},
): PaletteColor[] {
  if (pixels.length === 0) return [];

  const target = clamp(Math.floor(count), 1, Math.min(16, pixels.length));
  const points = pixels.map(rgbToOklab);
  const centers = chooseCenters(points, target, options.seed ?? 1);
  const iterations = options.iterations ?? 16;
  const assignments = new Int32Array(points.length).fill(-1);

  for (let iteration = 0; iteration < iterations; iteration += 1) {
    let changed = false;

    for (let index = 0; index < points.length; index += 1) {
      let best = 0;
      let bestDistance = Infinity;
      for (let center = 0; center < centers.length; center += 1) {
        const distance = distanceSquared(points[index], centers[center]);
        if (distance < bestDistance) {
          bestDistance = distance;
          best = center;
        }
      }
      if (assignments[index] !== best) {
        assignments[index] = best;
        changed = true;
      }
    }

    if (!changed && iteration > 0) break;

    const sums = centers.map(() => ({ L: 0, a: 0, b: 0, count: 0 }));
    for (let index = 0; index < points.length; index += 1) {
      const sum = sums[assignments[index]];
      const point = points[index];
      sum.L += point.L;
      sum.a += point.a;
      sum.b += point.b;
      sum.count += 1;
    }
    sums.forEach((sum, index) => {
      if (sum.count === 0) return;
      centers[index] = {
        L: sum.L / sum.count,
        a: sum.a / sum.count,
        b: sum.b / sum.count,
      };
    });
  }

  // Финальный проход: доли считаем по актуальным центрам.
  const counts = centers.map(() => 0);
  for (const point of points) {
    let best = 0;
    let bestDistance = Infinity;
    for (let center = 0; center < centers.length; center += 1) {
      const distance = distanceSquared(point, centers[center]);
      if (distance < bestDistance) {
        bestDistance = distance;
        best = center;
      }
    }
    counts[best] += 1;
  }

  // Разные центры иногда округляются в один HEX (например, на плоском фоне) —
  // объединяем такие цвета, чтобы не показывать дубли.
  const merged = new Map<string, number>();
  centers.forEach((center, index) => {
    if (counts[index] === 0) return;
    const hex = rgbToHex(oklabToRgb(center));
    merged.set(hex, (merged.get(hex) ?? 0) + counts[index] / points.length);
  });

  return [...merged.entries()]
    .map(([hex, share]) => ({ hex, share }))
    .sort((a, b) => b.share - a.share);
}

/** Берёт до `maxSamples` непрозрачных пикселей равномерно по изображению. */
export function samplePixels(
  data: Uint8ClampedArray,
  maxSamples = 12000,
  alphaThreshold = 24,
): Rgb[] {
  const total = Math.floor(data.length / 4);
  if (total === 0) return [];

  const step = Math.max(1, Math.floor(total / Math.max(1, maxSamples)));
  const pixels: Rgb[] = [];

  for (let index = 0; index < total; index += step) {
    const offset = index * 4;
    if (data[offset + 3] < alphaThreshold) continue;
    pixels.push({ r: data[offset], g: data[offset + 1], b: data[offset + 2] });
  }

  return pixels;
}
