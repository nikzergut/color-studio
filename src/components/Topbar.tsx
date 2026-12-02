import type { Language } from "../i18n";
import { useI18n } from "../i18n";
import { BookmarkIcon, ExportIcon } from "./Icons";

const LANGUAGES: Language[] = ["ru", "en"];

type Props = {
  onSave: () => void;
  onExport: () => void;
};

export function Topbar({ onSave, onExport }: Props) {
  const { language, setLanguage, t } = useI18n();

  return (
    <header className="topbar">
      <div className="brand">
        <div className="brand__mark" />
        <div>
          <h1>Color Studio</h1>
          <p>{t("brand.subtitle")}</p>
        </div>
      </div>
      <div className="topbar__actions">
        {/* biome-ignore lint/a11y/useSemanticElements: group role is intentional for this toggle set */}
        <div
          className="lang-switch"
          role="group"
          aria-label={t("language.switch")}
        >
          {LANGUAGES.map((item) => (
            <button
              type="button"
              key={item}
              className={`lang-switch__btn ${language === item ? "is-active" : ""}`}
              onClick={() => setLanguage(item)}
              aria-pressed={language === item}
            >
              {item.toUpperCase()}
            </button>
          ))}
        </div>
        <button type="button" className="btn btn--ghost" onClick={onSave}>
          <BookmarkIcon /> {t("action.save")}
        </button>
        <button type="button" className="btn btn--ghost" onClick={onExport}>
          <ExportIcon /> {t("action.exportCss")}
        </button>
      </div>
    </header>
  );
}
