import { useCallback, useEffect, useState } from "react";
import {
  normalizeSavedPalettes,
  type SavedPalette,
} from "../lib/savedPalettes";
import { storageGet, storageSet } from "../lib/storage";

const STORAGE_KEY = "color-studio:saved";

export function useSavedPalettes() {
  const [savedPalettes, setSavedPalettes] = useState<SavedPalette[]>(() =>
    normalizeSavedPalettes(storageGet<unknown>(STORAGE_KEY, [])),
  );

  useEffect(() => {
    storageSet(STORAGE_KEY, savedPalettes);
  }, [savedPalettes]);

  const removePalette = useCallback((id: string) => {
    setSavedPalettes((items) => items.filter((item) => item.id !== id));
  }, []);

  const addPalette = useCallback((palette: SavedPalette) => {
    setSavedPalettes((items) => [palette, ...items]);
  }, []);

  return { savedPalettes, setSavedPalettes, addPalette, removePalette };
}
