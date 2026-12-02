import { describe, expect, it } from "vitest";
import { hexToRgb, type Rgb } from "./color";
import {
  extractPalette,
  oklabToRgb,
  type PaletteColor,
  rgbToOklab,
  samplePixels,
} from "./imagePalette";

const CLOSE = 2;

function expectRgbClose(actual: Rgb, expected: Rgb, tolerance = CLOSE) {
  expect(Math.abs(actual.r - expected.r)).toBeLessThanOrEqual(tolerance);
  expect(Math.abs(actual.g - expected.g)).toBeLessThanOrEqual(tolerance);
  expect(Math.abs(actual.b - expected.b)).toBeLessThanOrEqual(tolerance);
}

function pixelsOf(entries: Array<{ hex: string; weight: number }>): Rgb[] {
  const pixels: Rgb[] = [];
  for (const { hex, weight } of entries) {
    const rgb = hexToRgb(hex);
    if (!rgb) throw new Error(`bad hex ${hex}`);
    for (let index = 0; index < weight; index += 1) pixels.push(rgb);
  }
  return pixels;
}

function findColor(
  palette: PaletteColor[],
  hex: string,
): PaletteColor | undefined {
  const expected = hexToRgb(hex);
  if (!expected) return undefined;
  return palette.find(({ hex: actual }) => {
    const rgb = hexToRgb(actual);
    return (
      rgb !== null &&
      Math.abs(rgb.r - expected.r) <= CLOSE &&
      Math.abs(rgb.g - expected.g) <= CLOSE &&
      Math.abs(rgb.b - expected.b) <= CLOSE
    );
  });
}

describe("OKLab", () => {
  it.each([
    "#FF0000",
    "#00FF00",
    "#0000FF",
    "#123456",
    "#FFFFFF",
    "#000000",
    "#ABCDEF",
  ])("round-trips %s", (hex) => {
    const rgb = hexToRgb(hex);
    if (!rgb) throw new Error("expected rgb");
    expectRgbClose(oklabToRgb(rgbToOklab(rgb)), rgb);
  });

  it("keeps lightness ordered", () => {
    expect(rgbToOklab({ r: 0, g: 0, b: 0 }).L).toBeCloseTo(0);
    expect(rgbToOklab({ r: 255, g: 255, b: 255 }).L).toBeCloseTo(1);
    expect(rgbToOklab({ r: 255, g: 0, b: 0 }).L).toBeLessThan(
      rgbToOklab({ r: 255, g: 255, b: 0 }).L,
    );
  });
});

describe("samplePixels", () => {
  it("skips fully transparent pixels", () => {
    const data = new Uint8ClampedArray([
      255, 0, 0, 255, 0, 255, 0, 255, 0, 0, 255, 0, 255, 255, 255, 255,
    ]);
    expect(samplePixels(data)).toEqual([
      { r: 255, g: 0, b: 0 },
      { r: 0, g: 255, b: 0 },
      { r: 255, g: 255, b: 255 },
    ]);
  });

  it("respects the sample cap", () => {
    const data = new Uint8ClampedArray(1000 * 4);
    for (let index = 0; index < 1000; index += 1) {
      data[index * 4] = index % 256;
      data[index * 4 + 3] = 255;
    }
    const pixels = samplePixels(data, 100);
    expect(pixels.length).toBeGreaterThan(90);
    expect(pixels.length).toBeLessThanOrEqual(101);
  });

  it("returns nothing for empty data", () => {
    expect(samplePixels(new Uint8ClampedArray())).toEqual([]);
  });
});

describe("extractPalette", () => {
  it("returns nothing for an empty image", () => {
    expect(extractPalette([], 6)).toEqual([]);
  });

  it("finds the dominant colors and their shares", () => {
    const pixels = pixelsOf([
      { hex: "#FF0000", weight: 60 },
      { hex: "#00FF00", weight: 30 },
      { hex: "#0000FF", weight: 10 },
    ]);
    const palette = extractPalette(pixels, 3);

    expect(palette).toHaveLength(3);
    expect(palette[0].share).toBeCloseTo(0.6, 2);
    expect(palette[1].share).toBeCloseTo(0.3, 2);
    expect(palette[2].share).toBeCloseTo(0.1, 2);
    expect(findColor(palette, "#FF0000")).toBeDefined();
    expect(findColor(palette, "#00FF00")).toBeDefined();
    expect(findColor(palette, "#0000FF")).toBeDefined();
    expect(palette.reduce((sum, color) => sum + color.share, 0)).toBeCloseTo(
      1,
      5,
    );
  });

  it("is deterministic for the same image", () => {
    const pixels = pixelsOf([
      { hex: "#112233", weight: 40 },
      { hex: "#AABBCC", weight: 35 },
      { hex: "#FF8800", weight: 25 },
    ]);
    expect(extractPalette(pixels, 4)).toEqual(extractPalette(pixels, 4));
  });

  it("never returns more colors than requested", () => {
    const pixels = pixelsOf([
      { hex: "#112233", weight: 10 },
      { hex: "#AABBCC", weight: 10 },
      { hex: "#FF8800", weight: 10 },
      { hex: "#228844", weight: 10 },
    ]);
    expect(extractPalette(pixels, 2).length).toBeLessThanOrEqual(2);
    expect(extractPalette(pixels, 10).length).toBeLessThanOrEqual(4);
  });

  it("returns a single color for a flat image", () => {
    const palette = extractPalette(
      pixelsOf([{ hex: "#7F5AF0", weight: 50 }]),
      6,
    );
    expect(palette).toHaveLength(1);
    expect(palette[0].share).toBeCloseTo(1);
    expect(findColor(palette, "#7F5AF0")).toBeDefined();
  });

  it("sorts colors from most to least common", () => {
    const pixels = pixelsOf([
      { hex: "#101010", weight: 5 },
      { hex: "#E0E0E0", weight: 90 },
      { hex: "#C03030", weight: 30 },
    ]);
    const palette = extractPalette(pixels, 3);
    const shares = palette.map((color) => color.share);
    expect(shares).toEqual([...shares].sort((a, b) => b - a));
  });
});
