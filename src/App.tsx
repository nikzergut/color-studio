import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type CSSProperties,
} from "react";
import { writeText as writeNativeText } from "@tauri-apps/plugin-clipboard-manager";
import { ColorWheel } from "./components/ColorWheel";
import { SvSquare } from "./components/SvSquare";
import { Slider } from "./components/Slider";
import { PhotoPalette } from "./components/PhotoPalette";
import {
  BookmarkIcon,
  CheckIcon,
  CopyIcon,
  DiceIcon,
  ExportIcon,
  SparkleIcon,
  TrashIcon,
} from "./components/Icons";
import { useI18n } from "./i18n";
import {
  contrastRatio,
  formatHsl,
  formatRgb,
  hexToHsl,
  hslToHex,
  hslToHsv,
  hslToRgb,
  hsvToHsl,
  randomHsl,
  readableTextColor,
  type Hsl,
  type Rgb,
} from "./lib/color";
import {
  generatePalette,
  HARMONIES,
  harmonyLabelKey,
  type HarmonyId,
} from "./lib/harmonies";
import { extractPalette, type PaletteColor } from "./lib/imagePalette";
import {
  normalizeHarmony,
  normalizeSavedPalettes,
  type SavedPalette,
} from "./lib/savedPalettes";
import { createId, storageGet, storageSet } from "./lib/storage";
import type { PhotoImage } from "./lib/image";
import type { Language } from "./i18n";
import "./App.css";

const STORAGE = {
  color: "color-studio:color",
  harmony: "color-studio:harmony",
  saved: "color-studio:saved",
};

const LANGUAGES: Language[] = ["ru", "en"];

type PaletteMode = "harmony" | "photo";

function loadInitialHsl(): Hsl {
  const stored = storageGet<string | null>(STORAGE.color, null);
  return (stored && hexToHsl(stored)) || { h: 262, s: 78, l: 58 };
}

function loadInitialHarmony(): HarmonyId {
  return normalizeHarmony(storageGet<unknown>(STORAGE.harmony, "complementary"));
}

export default function App() {
  const { language, setLanguage, t } = useI18n();
  const [hsl, setHsl] = useState<Hsl>(loadInitialHsl);
  const [harmony, setHarmony] = useState<HarmonyId>(loadInitialHarmony);
  const [savedPalettes, setSavedPalettes] = useState<SavedPalette[]>(() =>
    normalizeSavedPalettes(storageGet<unknown>(STORAGE.saved, [])),
  );
  const [mode, setMode] = useState<PaletteMode>("harmony");
  const [photoImage, setPhotoImage] = useState<PhotoImage | null>(null);
  const [photoPixels, setPhotoPixels] = useState<Rgb[]>([]);
  const [photoPalette, setPhotoPalette] = useState<PaletteColor[]>([]);
  const [photoCount, setPhotoCount] = useState(6);
  const [hexInput, setHexInput] = useState(() => hslToHex(loadInitialHsl()));
  const [toast, setToast] = useState<string | null>(null);

  const hsv = useMemo(() => hslToHsv(hsl), [hsl]);
  const rgb = useMemo(() => hslToRgb(hsl), [hsl]);
  const hex = useMemo(() => hslToHex(hsl), [hsl]);
  const palette = useMemo(() => generatePalette(hsl, harmony), [hsl, harmony]);
  const paletteHex = useMemo(() => palette.map(hslToHex), [palette]);

  useEffect(() => setHexInput(hex), [hex]);
  useEffect(() => storageSet(STORAGE.color, hex), [hex]);
  useEffect(() => storageSet(STORAGE.harmony, harmony), [harmony]);
  useEffect(() => storageSet(STORAGE.saved, savedPalettes), [savedPalettes]);
  useEffect(() => {
    if (!photoImage) return;
    const { url } = photoImage;
    return () => URL.revokeObjectURL(url);
  }, [photoImage]);
  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 1900);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const copyText = useCallback(
    async (text: string, message: string) => {
      let copied = false;
      try {
        // В Tauri это нативный буфер; в обычном браузере вызов упадёт — тогда используем веб-API.
        await writeNativeText(text);
        copied = true;
      } catch {
        try {
          if (!navigator.clipboard?.writeText) throw new Error("no clipboard api");
          await navigator.clipboard.writeText(text);
          copied = true;
        } catch {
          try {
            const field = document.createElement("textarea");
            field.value = text;
            field.style.position = "fixed";
            field.style.opacity = "0";
            document.body.appendChild(field);
            field.select();
            copied = document.execCommand("copy");
            field.remove();
          } catch {
            copied = false;
          }
        }
      }
      setToast(copied ? message : t("toast.copyFailed"));
    },
    [t],
  );

  const randomize = useCallback(() => {
    setHsl(randomHsl());
    setToast(t("toast.random"));
  }, [t]);

  const handlePhotoLoaded = useCallback(
    (image: PhotoImage, pixels: Rgb[]) => {
      setPhotoImage(image);
      setPhotoPixels(pixels);
      setPhotoPalette(extractPalette(pixels, photoCount));
      setToast(t("toast.photoReady"));
    },
    [photoCount, t],
  );

  function clearPhoto() {
    setPhotoImage(null);
    setPhotoPixels([]);
    setPhotoPalette([]);
  }

  function changePhotoCount(next: number) {
    setPhotoCount(next);
    if (photoPixels.length > 0) {
      setPhotoPalette(extractPalette(photoPixels, next));
    }
  }

  function pickPhotoColor(color: string) {
    const parsed = hexToHsl(color);
    if (parsed) setHsl(parsed);
    setToast(t("toast.picked", { hex: color }));
  }

  function commitHex() {
    const parsed = hexToHsl(hexInput);
    if (parsed) {
      setHsl(parsed);
    } else {
      setHexInput(hex);
      setToast(t("toast.badHex"));
    }
  }

  function saveHarmonyPalette() {
    const duplicate = savedPalettes.some(
      (item) => item.harmony === harmony && item.colors.join() === paletteHex.join(),
    );
    if (duplicate) {
      setToast(t("toast.duplicate"));
      return;
    }
    setSavedPalettes((items) => [
      {
        id: createId(),
        colors: paletteHex,
        harmony,
        base: hsl,
        createdAt: Date.now(),
      },
      ...items,
    ]);
    setToast(t("toast.saved"));
  }

  function savePhotoPalette() {
    if (photoPalette.length === 0) {
      setToast(t("toast.photoEmpty"));
      return;
    }

    const colors = photoPalette.map((color) => color.hex);
    const duplicate = savedPalettes.some(
      (item) => item.source === "photo" && item.colors.join() === colors.join(),
    );
    if (duplicate) {
      setToast(t("toast.duplicate"));
      return;
    }

    setSavedPalettes((items) => [
      {
        id: createId(),
        colors,
        shares: photoPalette.map((color) => color.share),
        harmony: null,
        source: "photo",
        base: hexToHsl(colors[0]) ?? undefined,
        createdAt: Date.now(),
      },
      ...items,
    ]);
    setToast(t("toast.photoSaved"));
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
      setToast(t("toast.photoEmpty"));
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
      setToast(t("toast.photoLoaded"));
      return;
    }

    const base = saved.base ?? hexToHsl(saved.colors[2]);
    if (base) setHsl(base);
    setHarmony(saved.harmony ?? "complementary");
    setMode("harmony");
    setToast(t("toast.loaded"));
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
      <header className="topbar">
        <div className="brand">
          <div className="brand__mark" />
          <div>
            <h1>Color Studio</h1>
            <p>{t("brand.subtitle")}</p>
          </div>
        </div>
        <div className="topbar__actions">
          <div className="lang-switch" role="group" aria-label={t("language.switch")}>
            {LANGUAGES.map((item) => (
              <button
                key={item}
                className={`lang-switch__btn ${language === item ? "is-active" : ""}`}
                onClick={() => setLanguage(item)}
                aria-pressed={language === item}
              >
                {item.toUpperCase()}
              </button>
            ))}
          </div>
          <button className="btn btn--ghost" onClick={savePalette}>
            <BookmarkIcon /> {t("action.save")}
          </button>
          <button className="btn btn--ghost" onClick={exportActiveCss}>
            <ExportIcon /> {t("action.exportCss")}
          </button>
        </div>
      </header>

      <main className="layout" id="main-content">
        <section className="card editor">
          <div className="section-head">
            <span className="eyebrow">{t("section.color")}</span>
            <h2>{t("title.colorWheel")}</h2>
          </div>

          <div className="picker">
            <ColorWheel
              hue={hsl.h}
              color={hex}
              onChange={(hue) => setHsl((current) => ({ ...current, h: hue }))}
            />
            <div className="picker__side">
              <SvSquare
                hue={hsl.h}
                saturation={hsv.s}
                value={hsv.v}
                onChange={(saturation, value) =>
                  setHsl((current) => ({
                    ...hsvToHsl({ h: current.h, s: saturation, v: value }),
                    h: current.h,
                  }))
                }
              />
              <div className="preview" style={{ background: hex, color: readableTextColor(hex) }}>
                <span className="preview__label">{t("preview.label")}</span>
                <strong className="preview__sample">Aa</strong>
                <span className="preview__contrast">
                  {t("preview.contrast", { value: contrastRatio(hex, "#FFFFFF").toFixed(1) })}
                </span>
              </div>
            </div>
          </div>

          <div className="sliders">
            <Slider
              label={t("slider.h")}
              value={hsl.h}
              max={360}
              display={`${Math.round(hsl.h)}°`}
              gradient="linear-gradient(to right, #ff5252, #ffd152, #52ff68, #52e0ff, #5268ff, #d752ff, #ff5252)"
              onChange={(hue) => setHsl((current) => ({ ...current, h: hue }))}
            />
            <Slider
              label={t("slider.s")}
              value={hsl.s}
              max={100}
              display={`${Math.round(hsl.s)}%`}
              gradient={`linear-gradient(to right, ${hslToHex({ ...hsl, s: 0 })}, ${hslToHex({ ...hsl, s: 100 })})`}
              onChange={(s) => setHsl((current) => ({ ...current, s }))}
            />
            <Slider
              label={t("slider.l")}
              value={hsl.l}
              max={100}
              display={`${Math.round(hsl.l)}%`}
              gradient={`linear-gradient(to right, #000000, ${hslToHex({ ...hsl, l: 50 })}, #ffffff)`}
              onChange={(l) => setHsl((current) => ({ ...current, l }))}
            />
          </div>

          <div className="values">
            <label className="hex-field">
              <span>{t("field.hex")}</span>
              <input
                value={hexInput}
                spellCheck={false}
                maxLength={7}
                onChange={(event) => setHexInput(event.target.value)}
                onBlur={commitHex}
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    commitHex();
                    event.currentTarget.blur();
                  }
                }}
              />
            </label>
            <div className="readout">
              <span>{t("field.rgb")}</span>
              <strong>{formatRgb(rgb)}</strong>
            </div>
            <div className="readout">
              <span>{t("field.hsl")}</span>
              <strong>{formatHsl(hsl)}</strong>
            </div>
          </div>
        </section>

        <section className="card palette-card">
          <div className="section-head section-head--row">
            <div>
              <span className="eyebrow">
                {mode === "photo" ? t("section.photo") : t("section.harmony")}
              </span>
              <h2>{mode === "photo" ? t("title.photo") : t("title.palette")}</h2>
            </div>
            <div className="section-head__tools">
              <div
                className="mode-switch"
                role="tablist"
                aria-label={t("mode.label")}
              >
                <button
                  type="button"
                  role="tab"
                  id="tab-harmony"
                  aria-selected={mode === "harmony"}
                  aria-controls="panel-harmony"
                  className={`mode-switch__btn ${mode === "harmony" ? "is-active" : ""}`}
                  onClick={() => setMode("harmony")}
                >
                  {t("mode.harmony")}
                </button>
                <button
                  type="button"
                  role="tab"
                  id="tab-photo"
                  aria-selected={mode === "photo"}
                  aria-controls="panel-photo"
                  className={`mode-switch__btn ${mode === "photo" ? "is-active" : ""}`}
                  onClick={() => setMode("photo")}
                >
                  {t("mode.photo")}
                </button>
              </div>
              {mode === "harmony" && (
                <button className="btn btn--primary" onClick={randomize}>
                  <DiceIcon /> {t("action.random")} <kbd>R</kbd>
                </button>
              )}
            </div>
          </div>

          <div
            className="palette-panel"
            id="panel-harmony"
            role="tabpanel"
            aria-labelledby="tab-harmony"
            hidden={mode !== "harmony"}
          >
            <div className="harmony-chips">
              {HARMONIES.map((item) => (
                <span className="chip-wrap" key={item.id}>
                  <button
                    className={`chip ${harmony === item.id ? "chip--active" : ""}`}
                    onClick={() => setHarmony(item.id)}
                    aria-describedby={`chip-tip-${item.id}`}
                  >
                    {t(item.labelKey)}
                  </button>
                  <span
                    className="chip-tooltip"
                    id={`chip-tip-${item.id}`}
                    role="tooltip"
                  >
                    <strong>
                      {t(item.labelKey)} · {t(item.hintKey)}
                    </strong>
                    {t(item.descKey)}
                  </span>
                </span>
              ))}
            </div>

            <div className="swatches">
              {paletteHex.map((color, index) => (
                <div
                  className="swatch"
                  key={`${index}-${color}`}
                  style={{ background: color, color: readableTextColor(color) }}
                >
                  <button
                    className="swatch__main"
                    onClick={() => setHsl(palette[index])}
                    title={t("swatch.setBase")}
                  >
                    <span className="swatch__index">{String(index + 1).padStart(2, "0")}</span>
                    <span className="swatch__info">
                      <strong>{color}</strong>
                      <small>{formatRgb(hslToRgb(palette[index]))}</small>
                    </span>
                  </button>
                  <button
                    className="swatch__copy"
                    onClick={() => void copyText(color, t("toast.copied", { hex: color }))}
                    title={t("swatch.copy")}
                    aria-label={t("swatch.copy")}
                  >
                    <CopyIcon />
                  </button>
                </div>
              ))}
            </div>

            <div className="palette-note">
              <SparkleIcon />
              <span>
                {t("palette.note", { scheme: t(harmonyLabelKey(harmony)) })}
              </span>
            </div>
          </div>

          <div
            className="palette-panel"
            id="panel-photo"
            role="tabpanel"
            aria-labelledby="tab-photo"
            hidden={mode !== "photo"}
          >
            <PhotoPalette
              image={photoImage}
              palette={photoPalette}
              count={photoCount}
              active={mode === "photo"}
              onImageLoaded={handlePhotoLoaded}
              onImageClear={clearPhoto}
              onCountChange={changePhotoCount}
              onPickColor={pickPhotoColor}
              onSave={savePhotoPalette}
              onCopy={(color) => void copyText(color, t("toast.copied", { hex: color }))}
            />
          </div>

          <div className="saved">
            <div className="saved__head">
              <h3>{t("saved.title")}</h3>
              <span>{savedPalettes.length}</span>
            </div>
            {savedPalettes.length === 0 ? (
              <p className="saved__empty">{t("saved.empty")}</p>
            ) : (
              <div className="saved__list">
                {savedPalettes.map((saved) => (
                  <div className="saved-item" key={saved.id}>
                    <div className="saved-item__colors">
                      {saved.colors.map((color, index) => (
                        <span key={`${saved.id}-${index}`} style={{ background: color }} />
                      ))}
                    </div>
                    <div className="saved-item__meta">
                      <strong>
                        {saved.source === "photo"
                          ? t("saved.photo")
                          : t(harmonyLabelKey(saved.harmony ?? "complementary"))}
                      </strong>
                      <small>{saved.colors.slice(0, 3).join(" · ")}</small>
                    </div>
                    <button
                      className="icon-btn"
                      onClick={() => loadPalette(saved)}
                      title={t("action.load")}
                      aria-label={t("action.load")}
                    >
                      <CheckIcon />
                    </button>
                    <button
                      className="icon-btn icon-btn--danger"
                      onClick={() =>
                        setSavedPalettes((items) => items.filter((item) => item.id !== saved.id))
                      }
                      title={t("action.delete")}
                      aria-label={t("action.delete")}
                    >
                      <TrashIcon />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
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
