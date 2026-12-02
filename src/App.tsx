import {
  type CSSProperties,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";
import { ColorEditor } from "./components/ColorEditor";
import { PaletteWorkspace } from "./components/PaletteWorkspace";
import { Topbar } from "./components/Topbar";
import { usePhotoPalette } from "./hooks/usePhotoPalette";
import { useSavedPalettes } from "./hooks/useSavedPalettes";
import { useToast } from "./hooks/useToast";
import { useI18n } from "./i18n";
import { copyToClipboard } from "./lib/clipboard";
import {
  type Hsl,
  hexToHsl,
  hslToHex,
  hslToHsv,
  hslToRgb,
  randomHsl,
  readableTextColor,
} from "./lib/color";
import { generatePalette, type HarmonyId } from "./lib/harmonies";
import { normalizeHarmony, type SavedPalette } from "./lib/savedPalettes";
import { createId, storageGet, storageSet } from "./lib/storage";

import "./App.css";

const STORAGE = {
  color: "color-studio:color",
  harmony: "color-studio:harmony",
  saved: "color-studio:saved",
};

type PaletteMode = "harmony" | "photo";

function loadInitialHsl(): Hsl {
  const stored = storageGet<string | null>(STORAGE.color, null);
  return (stored && hexToHsl(stored)) || { h: 262, s: 78, l: 58 };
}

function loadInitialHarmony(): HarmonyId {
  return normalizeHarmony(
    storageGet<unknown>(STORAGE.harmony, "complementary"),
  );
}

export default function App() {
  const { t } = useI18n();
  const [hsl, setHsl] = useState<Hsl>(loadInitialHsl);
  const [harmony, setHarmony] = useState<HarmonyId>(loadInitialHarmony);
  const { savedPalettes, addPalette, removePalette } = useSavedPalettes();
  const [mode, setMode] = useState<PaletteMode>("harmony");
  const [hexInput, setHexInput] = useState(() => hslToHex(loadInitialHsl()));
  const { toast, showToast } = useToast();
  const {
    image: photoImage,
    pixels: _photoPixels,
    palette: photoPalette,
    count: photoCount,
    setImage: setPhotoImage,
    setPixels: setPhotoPixels,
    setPalette: setPhotoPalette,
    setCount: setPhotoCount,
    handleLoaded: handlePhotoLoaded,
    clear: clearPhoto,
    changeCount: changePhotoCount,
    pickColor: pickPhotoColor,
  } = usePhotoPalette({ onPickBase: setHsl, showToast, t });

  const hsv = useMemo(() => hslToHsv(hsl), [hsl]);
  const rgb = useMemo(() => hslToRgb(hsl), [hsl]);
  const hex = useMemo(() => hslToHex(hsl), [hsl]);
  const palette = useMemo(() => generatePalette(hsl, harmony), [hsl, harmony]);
  const paletteHex = useMemo(() => palette.map(hslToHex), [palette]);

  useEffect(() => setHexInput(hex), [hex]);
  useEffect(() => storageSet(STORAGE.color, hex), [hex]);
  useEffect(() => storageSet(STORAGE.harmony, harmony), [harmony]);

  const copyText = useCallback(
    async (text: string, message: string) => {
      const copied = await copyToClipboard(text);
      showToast(copied ? message : t("toast.copyFailed"));
    },
    [showToast, t],
  );

  const randomize = useCallback(() => {
    setHsl(randomHsl());
    showToast(t("toast.random"));
  }, [showToast, t]);

  function commitHex() {
    const parsed = hexToHsl(hexInput);
    if (parsed) {
      setHsl(parsed);
    } else {
      setHexInput(hex);
      showToast(t("toast.badHex"));
    }
  }

  function saveHarmonyPalette() {
    const duplicate = savedPalettes.some(
      (item) =>
        item.harmony === harmony && item.colors.join() === paletteHex.join(),
    );
    if (duplicate) {
      showToast(t("toast.duplicate"));
      return;
    }
    addPalette({
      id: createId(),
      colors: paletteHex,
      harmony,
      base: hsl,
      createdAt: Date.now(),
    });
    showToast(t("toast.saved"));
  }

  function savePhotoPalette() {
    if (photoPalette.length === 0) {
      showToast(t("toast.photoEmpty"));
      return;
    }

    const colors = photoPalette.map((color) => color.hex);
    const duplicate = savedPalettes.some(
      (item) => item.source === "photo" && item.colors.join() === colors.join(),
    );
    if (duplicate) {
      showToast(t("toast.duplicate"));
      return;
    }

    addPalette({
      id: createId(),
      colors,
      shares: photoPalette.map((color) => color.share),
      harmony: null,
      source: "photo",
      base: hexToHsl(colors[0]) ?? undefined,
      createdAt: Date.now(),
    });
    showToast(t("toast.photoSaved"));
  }

  function savePalette() {
    if (mode === "photo") {
      savePhotoPalette();
    } else {
      saveHarmonyPalette();
    }
  }

  function exportCss(colors: string[]) {
    if (colors.length === 0) {
      showToast(t("toast.photoEmpty"));
      return;
    }
    const css = `:root {\n${colors.map((color, index) => `  --color-${index + 1}: ${color};`).join("\n")}\n}`;
    void copyText(css, t("toast.css"));
  }

  function exportActiveCss() {
    exportCss(
      mode === "photo" ? photoPalette.map((color) => color.hex) : paletteHex,
    );
  }

  function loadPalette(saved: SavedPalette) {
    if (saved.source === "photo") {
      setMode("photo");
      setPhotoImage(null);
      setPhotoPixels([]);
      setPhotoCount(Math.min(10, Math.max(3, saved.colors.length)));
      setPhotoPalette(
        saved.colors.map((hex, index) => ({
          hex,
          share: saved.shares?.[index] ?? 1 / saved.colors.length,
        })),
      );
      const base = saved.base ?? hexToHsl(saved.colors[0] ?? "");
      if (base) setHsl(base);
      showToast(t("toast.photoLoaded"));
      return;
    }

    const base = saved.base ?? hexToHsl(saved.colors[2]);
    if (base) setHsl(base);
    setHarmony(saved.harmony ?? "complementary");
    setMode("harmony");
    showToast(t("toast.loaded"));
  }

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target?.tagName === "INPUT" || target?.tagName === "TEXTAREA") return;
      if (
        mode === "harmony" &&
        event.key.toLowerCase() === "r" &&
        !event.ctrlKey &&
        !event.metaKey &&
        !event.altKey
      ) {
        randomize();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mode, randomize]);

  const themeStyle = {
    "--accent": hex,
    "--accent-text": readableTextColor(hex),
  } as CSSProperties;

  return (
    <div className="app" style={themeStyle}>
      <a className="skip-link" href="#main-content">
        {t("a11y.skip")}
      </a>
      <Topbar onSave={savePalette} onExport={exportActiveCss} />

      <main className="layout" id="main-content" tabIndex={-1}>
        <ColorEditor
          hsl={hsl}
          hsv={hsv}
          hex={hex}
          rgb={rgb}
          hexInput={hexInput}
          onHslChange={setHsl}
          onHexInputChange={setHexInput}
          onHexCommit={commitHex}
        />

        <PaletteWorkspace
          mode={mode}
          onModeChange={setMode}
          harmony={harmony}
          onHarmonyChange={setHarmony}
          palette={palette}
          paletteHex={paletteHex}
          onPickBase={setHsl}
          onRandomize={randomize}
          photoImage={photoImage}
          photoPalette={photoPalette}
          photoCount={photoCount}
          onPhotoLoaded={handlePhotoLoaded}
          onPhotoClear={clearPhoto}
          onPhotoCountChange={changePhotoCount}
          onPhotoPickColor={pickPhotoColor}
          onPhotoSave={savePhotoPalette}
          savedPalettes={savedPalettes}
          onLoadPalette={loadPalette}
          onDeletePalette={removePalette}
          onCopy={(color) =>
            void copyText(color, t("toast.copied", { hex: color }))
          }
        />
      </main>

      <footer className="footer">
        <span>{t("footer.brand")}</span>
        {mode === "harmony" && <span>{t("footer.hint", { key: "R" })}</span>}
      </footer>

      <div
        className={`toast ${toast ? "toast--visible" : ""}`}
        role="status"
        aria-live="polite"
        aria-atomic="true"
      >
        {toast}
      </div>
    </div>
  );
}
