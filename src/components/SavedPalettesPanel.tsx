import { useI18n } from "../i18n";
import { harmonyLabelKey } from "../lib/harmonies";
import type { SavedPalette } from "../lib/savedPalettes";
import { CheckIcon, TrashIcon } from "./Icons";

type Props = {
  palettes: SavedPalette[];
  onLoad: (palette: SavedPalette) => void;
  onDelete: (id: string) => void;
};

export function SavedPalettesPanel({ palettes, onLoad, onDelete }: Props) {
  const { t } = useI18n();

  return (
    <div className="saved">
      <div className="saved__head">
        <h3>{t("saved.title")}</h3>
        <span>{palettes.length}</span>
      </div>
      {palettes.length === 0 ? (
        <p className="saved__empty">{t("saved.empty")}</p>
      ) : (
        <div className="saved__list">
          {palettes.map((saved) => (
            <div className="saved-item" key={saved.id}>
              <div className="saved-item__colors">
                {saved.colors.map((color, index) => (
                  <span
                    // biome-ignore lint/suspicious/noArrayIndexKey: palette colors are positional
                    key={`${saved.id}-${index}`}
                    style={{ background: color }}
                  />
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
                type="button"
                className="icon-btn"
                onClick={() => onLoad(saved)}
                title={t("action.load")}
                aria-label={t("action.load")}
              >
                <CheckIcon />
              </button>
              <button
                type="button"
                className="icon-btn icon-btn--danger"
                onClick={() => onDelete(saved.id)}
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
  );
}
