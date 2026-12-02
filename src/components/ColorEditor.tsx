import { useI18n } from "../i18n";
import {
  contrastRatio,
  formatHsl,
  formatRgb,
  type Hsl,
  hslToHex,
  hsvToHsl,
  type Rgb,
  readableTextColor,
} from "../lib/color";
import { ColorWheel } from "./ColorWheel";
import { Slider } from "./Slider";
import { SvSquare } from "./SvSquare";

type Props = {
  hsl: Hsl;
  hsv: { h: number; s: number; v: number };
  hex: string;
  rgb: Rgb;
  hexInput: string;
  onHslChange: (updater: Hsl | ((prev: Hsl) => Hsl)) => void;
  onHexInputChange: (value: string) => void;
  onHexCommit: () => void;
};

export function ColorEditor({
  hsl,
  hsv,
  hex,
  rgb,
  hexInput,
  onHslChange,
  onHexInputChange,
  onHexCommit,
}: Props) {
  const { t } = useI18n();

  return (
    <section className="card editor">
      <div className="section-head">
        <span className="eyebrow">{t("section.color")}</span>
        <h2>{t("title.colorWheel")}</h2>
      </div>

      <div className="picker">
        <ColorWheel
          hue={hsl.h}
          color={hex}
          onChange={(hue) => onHslChange((current) => ({ ...current, h: hue }))}
        />
        <div className="picker__side">
          <SvSquare
            hue={hsl.h}
            saturation={hsv.s}
            value={hsv.v}
            onChange={(saturation, value) =>
              onHslChange((current) => ({
                ...hsvToHsl({ h: current.h, s: saturation, v: value }),
                h: current.h,
              }))
            }
          />
          <div
            className="preview"
            style={{ background: hex, color: readableTextColor(hex) }}
          >
            <span className="preview__label">{t("preview.label")}</span>
            <strong className="preview__sample">Aa</strong>
            <span className="preview__contrast">
              {t("preview.contrast", {
                value: contrastRatio(hex, "#FFFFFF").toFixed(1),
              })}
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
          onChange={(hue) => onHslChange((current) => ({ ...current, h: hue }))}
        />
        <Slider
          label={t("slider.s")}
          value={hsl.s}
          max={100}
          display={`${Math.round(hsl.s)}%`}
          gradient={`linear-gradient(to right, ${hslToHex({ ...hsl, s: 0 })}, ${hslToHex({ ...hsl, s: 100 })})`}
          onChange={(s) => onHslChange((current) => ({ ...current, s }))}
        />
        <Slider
          label={t("slider.l")}
          value={hsl.l}
          max={100}
          display={`${Math.round(hsl.l)}%`}
          gradient={`linear-gradient(to right, #000000, ${hslToHex({ ...hsl, l: 50 })}, #ffffff)`}
          onChange={(l) => onHslChange((current) => ({ ...current, l }))}
        />
      </div>

      <div className="values">
        <label className="hex-field">
          <span>{t("field.hex")}</span>
          <input
            value={hexInput}
            spellCheck={false}
            maxLength={7}
            onChange={(event) => onHexInputChange(event.target.value)}
            onBlur={onHexCommit}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                onHexCommit();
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
  );
}
