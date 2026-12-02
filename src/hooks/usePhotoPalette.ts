import { useCallback, useEffect, useState } from "react";
import type { TranslationKey } from "../i18n";
import { type Hsl, hexToHsl, type Rgb } from "../lib/color";
import type { PhotoImage } from "../lib/image";
import { extractPalette, type PaletteColor } from "../lib/imagePalette";

type Options = {
  onPickBase: (hsl: Hsl) => void;
  showToast: (message: string) => void;
  t: (key: TranslationKey, params?: Record<string, string | number>) => string;
};

export function usePhotoPalette({ onPickBase, showToast, t }: Options) {
  const [image, setImage] = useState<PhotoImage | null>(null);
  const [pixels, setPixels] = useState<Rgb[]>([]);
  const [palette, setPalette] = useState<PaletteColor[]>([]);
  const [count, setCount] = useState(6);

  useEffect(() => {
    if (!image) return;
    const { url } = image;
    return () => URL.revokeObjectURL(url);
  }, [image]);

  const handleLoaded = useCallback(
    (nextImage: PhotoImage, nextPixels: Rgb[]) => {
      setImage(nextImage);
      setPixels(nextPixels);
      setPalette(extractPalette(nextPixels, count));
      showToast(t("toast.photoReady"));
    },
    [count, showToast, t],
  );

  const clear = useCallback(() => {
    setImage(null);
    setPixels([]);
    setPalette([]);
  }, []);

  const changeCount = useCallback(
    (next: number) => {
      setCount(next);
      if (pixels.length > 0) {
        setPalette(extractPalette(pixels, next));
      }
    },
    [pixels],
  );

  const pickColor = useCallback(
    (color: string) => {
      const parsed = hexToHsl(color);
      if (parsed) onPickBase(parsed);
      showToast(t("toast.picked", { hex: color }));
    },
    [onPickBase, showToast, t],
  );

  return {
    image,
    pixels,
    palette,
    count,
    setImage,
    setPixels,
    setPalette,
    setCount,
    handleLoaded,
    clear,
    changeCount,
    pickColor,
  };
}
