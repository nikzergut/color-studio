import type { Rgb } from "./color";
import { samplePixels } from "./imagePalette";

/** Загруженное фото: уменьшенная копия для показа, клика-пипетки и анализа. */
export type PhotoImage = {
  url: string;
  width: number;
  height: number;
  data: ImageData;
};

const MAX_DIMENSION = 1024;

function decodeImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const element = new Image();
    element.onload = () => resolve(element);
    element.onerror = () => reject(new Error("image decode failed"));
    element.src = url;
  });
}

/** Открывает любой файл изображения, который умеет декодировать WebView, и
 *  возвращает уменьшенную копию (не больше 1024 px по длинной стороне) вместе
 *  с выборкой пикселей для построения палитры. */
export async function loadImageFile(
  file: File,
): Promise<{ image: PhotoImage; pixels: Rgb[] }> {
  const url = URL.createObjectURL(file);

  try {
    const element = await decodeImage(url);
    if (!element.naturalWidth || !element.naturalHeight) {
      throw new Error("image has no size");
    }

    const scale = Math.min(
      1,
      MAX_DIMENSION / Math.max(element.naturalWidth, element.naturalHeight),
    );
    const width = Math.max(1, Math.round(element.naturalWidth * scale));
    const height = Math.max(1, Math.round(element.naturalHeight * scale));

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d", { willReadFrequently: true });
    if (!context) throw new Error("canvas is unavailable");

    context.drawImage(element, 0, 0, width, height);
    const data = context.getImageData(0, 0, width, height);

    return {
      image: { url, width, height, data },
      pixels: samplePixels(data.data),
    };
  } catch (error) {
    URL.revokeObjectURL(url);
    throw error;
  }
}
