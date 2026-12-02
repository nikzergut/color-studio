import { useI18n } from "../i18n";
import { formatRgb, hslToRgb, readableTextColor, type Hsl } from "../lib/color";
import { HARMONIES, harmonyLabelKey, type HarmonyId } from "../lib/harmonies";
import { CopyIcon, SparkleIcon } from "./Icons";

type Props = {
  harmony: HarmonyId;
  palette: Hsl[];
  paletteHex: string[];
  onHarmonyChange: (id: HarmonyId) => void;
  onPickBase: (color: Hsl) => void;
  onCopy: (hex: string) => void;
};

export function HarmonyPalettePanel({
  harmony,
  palette,
  paletteHex,
  onHarmonyChange,
  onPickBase,
  onCopy,
}: Props) {
  const { t } = useI18n();

  return (
    <>
      <div className="harmony-chips">
        {HARMONIES.map((item) => (
          <span className="chip-wrap" key={item.id}>
            <button
              className={`chip ${harmony === item.id ? "chip--active" : ""}`}
              onClick={() => onHarmonyChange(item.id)}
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
              onClick={() => onPickBase(palette[index])}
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
              onClick={() => onCopy(color)}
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
        <span>{t("palette.note", { scheme: t(harmonyLabelKey(harmony)) })}</span>
      </div>
    </>
  );
}
