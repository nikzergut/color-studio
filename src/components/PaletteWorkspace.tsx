import { useI18n } from "../i18n";
import type { Hsl } from "../lib/color";
import type { HarmonyId } from "../lib/harmonies";
import type { PhotoImage } from "../lib/image";
import type { PaletteColor } from "../lib/imagePalette";
import type { SavedPalette } from "../lib/savedPalettes";
import { HarmonyPalettePanel } from "./HarmonyPalettePanel";
import { DiceIcon } from "./Icons";
import { PhotoPalette } from "./PhotoPalette";
import { SavedPalettesPanel } from "./SavedPalettesPanel";

type PaletteMode = "harmony" | "photo";

type Props = {
  mode: PaletteMode;
  onModeChange: (mode: PaletteMode) => void;
  harmony: HarmonyId;
  onHarmonyChange: (id: HarmonyId) => void;
  palette: Hsl[];
  paletteHex: string[];
  onPickBase: (hsl: Hsl) => void;
  onRandomize: () => void;
  photoImage: PhotoImage | null;
  photoPalette: PaletteColor[];
  photoCount: number;
  onPhotoLoaded: (
    image: PhotoImage,
    pixels: { r: number; g: number; b: number }[],
  ) => void;
  onPhotoClear: () => void;
  onPhotoCountChange: (count: number) => void;
  onPhotoPickColor: (hex: string) => void;
  onPhotoSave: () => void;
  savedPalettes: SavedPalette[];
  onLoadPalette: (palette: SavedPalette) => void;
  onDeletePalette: (id: string) => void;
  onCopy: (hex: string) => void;
};

export function PaletteWorkspace({
  mode,
  onModeChange,
  harmony,
  onHarmonyChange,
  palette,
  paletteHex,
  onPickBase,
  onRandomize,
  photoImage,
  photoPalette,
  photoCount,
  onPhotoLoaded,
  onPhotoClear,
  onPhotoCountChange,
  onPhotoPickColor,
  onPhotoSave,
  savedPalettes,
  onLoadPalette,
  onDeletePalette,
  onCopy,
}: Props) {
  const { t } = useI18n();

  return (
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
              onClick={() => onModeChange("harmony")}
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
              onClick={() => onModeChange("photo")}
            >
              {t("mode.photo")}
            </button>
          </div>
          {mode === "harmony" && (
            <button
              type="button"
              className="btn btn--primary"
              onClick={onRandomize}
            >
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
        <HarmonyPalettePanel
          harmony={harmony}
          palette={palette}
          paletteHex={paletteHex}
          onHarmonyChange={onHarmonyChange}
          onPickBase={onPickBase}
          onCopy={onCopy}
        />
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
          onImageLoaded={onPhotoLoaded}
          onImageClear={onPhotoClear}
          onCountChange={onPhotoCountChange}
          onPickColor={onPhotoPickColor}
          onSave={onPhotoSave}
          onCopy={onCopy}
        />
      </div>

      <SavedPalettesPanel
        palettes={savedPalettes}
        onLoad={onLoadPalette}
        onDelete={onDeletePalette}
      />
    </section>
  );
}
