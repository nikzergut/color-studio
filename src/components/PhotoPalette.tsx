import {
  type DragEvent as ReactDragEvent,
  type KeyboardEvent as ReactKeyboardEvent,
  type MouseEvent as ReactMouseEvent,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { useI18n } from "../i18n";
import { type Rgb, rgbToHex } from "../lib/color";
import { loadImageFile, type PhotoImage } from "../lib/image";
import type { PaletteColor } from "../lib/imagePalette";
import {
  BookmarkIcon,
  CopyIcon,
  PhotoIcon,
  TrashIcon,
  UploadIcon,
} from "./Icons";

type Props = {
  image: PhotoImage | null;
  palette: PaletteColor[];
  count: number;
  active: boolean;
  onImageLoaded: (image: PhotoImage, pixels: Rgb[]) => void;
  onImageClear: () => void;
  onCountChange: (count: number) => void;
  onPickColor: (hex: string) => void;
  onSave: () => void;
  onCopy: (hex: string) => void;
};

export function PhotoPalette({
  image,
  palette,
  count,
  active,
  onImageLoaded,
  onImageClear,
  onCountChange,
  onPickColor,
  onSave,
  onCopy,
}: Props) {
  const { t } = useI18n();
  const inputRef = useRef<HTMLInputElement>(null);
  const mountedRef = useRef(true);
  const [dragging, setDragging] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [cursor, setCursor] = useState<{ x: number; y: number } | null>(null);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const openPicker = () => inputRef.current?.click();

  const handleFile = useCallback(
    async (file: File | null | undefined) => {
      if (!file) return;
      if (!file.type.startsWith("image/")) {
        setError(t("photo.errorType"));
        return;
      }

      setError(null);
      setLoading(true);
      try {
        const loaded = await loadImageFile(file);
        if (!mountedRef.current) return;
        onImageLoaded(loaded.image, loaded.pixels);
      } catch {
        if (mountedRef.current) setError(t("photo.errorRead"));
      } finally {
        if (mountedRef.current) setLoading(false);
      }
    },
    [onImageLoaded, t],
  );

  useEffect(() => {
    if (!active) return;
    const onPaste = (event: ClipboardEvent) => {
      const file = Array.from(event.clipboardData?.files ?? []).find((item) =>
        item.type.startsWith("image/"),
      );
      if (!file) return;
      event.preventDefault();
      void handleFile(file);
    };
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  }, [active, handleFile]);

  useEffect(() => {
    if (!active) return;
    // Prevent the browser from navigating to a dropped file outside the drop zone.
    const prevent = (event: DragEvent) => event.preventDefault();
    window.addEventListener("dragover", prevent);
    window.addEventListener("drop", prevent);
    return () => {
      window.removeEventListener("dragover", prevent);
      window.removeEventListener("drop", prevent);
    };
  }, [active]);

  const handleDrop = (event: ReactDragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setDragging(false);
    void handleFile(event.dataTransfer.files?.[0]);
  };

  useEffect(() => {
    setCursor(image ? { x: 0.5, y: 0.5 } : null);
  }, [image]);

  const pickAtNormalized = (nx: number, ny: number) => {
    if (!image) return;
    const px = Math.min(
      image.width - 1,
      Math.max(0, Math.floor(nx * image.width)),
    );
    const py = Math.min(
      image.height - 1,
      Math.max(0, Math.floor(ny * image.height)),
    );
    const offset = (py * image.width + px) * 4;
    const data = image.data.data;
    onPickColor(
      rgbToHex({ r: data[offset], g: data[offset + 1], b: data[offset + 2] }),
    );
  };

  const sampleColor = (event: ReactMouseEvent<HTMLImageElement>) => {
    if (!image) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const ratio = image.width / image.height;

    let width = rect.width;
    let height = width / ratio;
    if (height > rect.height) {
      height = rect.height;
      width = height * ratio;
    }

    const x = event.clientX - rect.left - (rect.width - width) / 2;
    const y = event.clientY - rect.top - (rect.height - height) / 2;
    if (x < 0 || y < 0 || x > width || y > height) return;

    pickAtNormalized(x / width, y / height);
  };

  const handleImageKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (!image) return;
    const step = event.shiftKey ? 0.1 : 0.02;
    const current = cursor ?? { x: 0.5, y: 0.5 };
    const next = { ...current };
    if (event.key === "ArrowLeft") next.x = Math.max(0, current.x - step);
    else if (event.key === "ArrowRight") next.x = Math.min(1, current.x + step);
    else if (event.key === "ArrowUp") next.y = Math.max(0, current.y - step);
    else if (event.key === "ArrowDown") next.y = Math.min(1, current.y + step);
    else if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      pickAtNormalized(current.x, current.y);
      return;
    } else {
      return;
    }
    event.preventDefault();
    setCursor(next);
  };

  return (
    <div className="photo-panel">
      <input
        ref={inputRef}
        className="photo-input"
        type="file"
        accept="image/*"
        onChange={(event) => {
          const file = event.currentTarget.files?.[0];
          event.currentTarget.value = "";
          void handleFile(file);
        }}
      />

      <div className={`photo-work${image ? " photo-work--split" : ""}`}>
        {/* biome-ignore lint/a11y/noStaticElementInteractions: filled state is a keyboard-navigable color picker region */}
        <div
          className={`photo-drop${image ? " photo-drop--filled" : ""}${dragging ? " is-dragging" : ""}`}
          {...(image
            ? {
                tabIndex: 0,
                role: "group",
                "aria-label": t("photo.pickHint"),
                onKeyDown: handleImageKeyDown,
              }
            : {
                role: "button",
                tabIndex: 0,
                "aria-label": t("photo.upload"),
                onClick: openPicker,
                onKeyDown: (event: ReactKeyboardEvent<HTMLDivElement>) => {
                  if (event.key !== "Enter" && event.key !== " ") return;
                  event.preventDefault();
                  openPicker();
                },
              })}
          onDragEnter={() => setDragging(true)}
          onDragOver={(event) => {
            event.preventDefault();
            setDragging(true);
          }}
          onDragLeave={(event) => {
            if (
              event.currentTarget.contains(event.relatedTarget as Node | null)
            )
              return;
            setDragging(false);
          }}
          onDrop={handleDrop}
        >
          {image ? (
            <>
              <div
                className="photo-drop__frame"
                style={{ aspectRatio: `${image.width} / ${image.height}` }}
              >
                {/* biome-ignore lint/a11y/useKeyWithClickEvents: keyboard picking is handled by the focusable parent container */}
                <img
                  className="photo-drop__image"
                  src={image.url}
                  alt={t("title.photo")}
                  width={image.width}
                  height={image.height}
                  draggable={false}
                  onClick={sampleColor}
                />
                {cursor && (
                  <span
                    className="photo-drop__cursor"
                    style={{
                      left: `${cursor.x * 100}%`,
                      top: `${cursor.y * 100}%`,
                    }}
                    aria-hidden="true"
                  />
                )}
              </div>
              <span className="photo-drop__hint">{t("photo.pickHint")}</span>
            </>
          ) : (
            <div className="photo-drop__empty">
              <span className="photo-drop__icon">
                <PhotoIcon size={26} />
              </span>
              <strong>{t("photo.emptyTitle")}</strong>
              <span>{t("photo.emptyHint")}</span>
              <span className="photo-drop__paste">{t("photo.pasteHint")}</span>
            </div>
          )}
          {loading && (
            <span className="photo-drop__loading">{t("photo.loading")}</span>
          )}
        </div>

        {palette.length > 0 && (
          // biome-ignore lint/a11y/useSemanticElements: keeping div to avoid CSS list reset churn
          <div className="photo-list" role="list" aria-label={t("title.photo")}>
            {palette.map(({ hex, share }, index) => (
              <div
                className="photo-row"
                // biome-ignore lint/suspicious/noArrayIndexKey: palette color+index is stable within extracted palette
                key={`${index}-${hex}`}
              >
                <button
                  type="button"
                  className="photo-row__main"
                  onClick={() => onPickColor(hex)}
                  title={t("swatch.setBase")}
                >
                  <span
                    className="photo-row__dot"
                    style={{ background: hex }}
                    aria-hidden="true"
                  />
                  <span className="photo-row__hex">{hex}</span>
                  {share > 0 && (
                    <span className="photo-row__share">
                      {t("photo.share", { value: Math.round(share * 100) })}
                    </span>
                  )}
                </button>
                <button
                  type="button"
                  className="photo-row__copy"
                  onClick={() => onCopy(hex)}
                  title={t("swatch.copy")}
                  aria-label={t("swatch.copy")}
                >
                  <CopyIcon size={13} />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {error && (
        <p className="photo-error" role="alert">
          {error}
        </p>
      )}

      <div className="photo-controls">
        {image ? (
          <label className="photo-count">
            <span>{t("photo.count")}</span>
            <input
              type="range"
              min={3}
              max={10}
              value={count}
              onChange={(event) => onCountChange(Number(event.target.value))}
            />
            <strong>{count}</strong>
          </label>
        ) : palette.length === 0 ? (
          <span className="photo-controls__hint">
            {t("photo.emptyPalette")}
          </span>
        ) : null}

        <div className="photo-actions">
          <button
            type="button"
            className="btn btn--ghost btn--small"
            onClick={openPicker}
          >
            <UploadIcon /> {image ? t("photo.replace") : t("photo.upload")}
          </button>
          {image && (
            <button
              type="button"
              className="btn btn--ghost btn--small"
              onClick={onImageClear}
            >
              <TrashIcon /> {t("photo.remove")}
            </button>
          )}
          <button
            type="button"
            className="btn btn--primary btn--small"
            onClick={onSave}
            disabled={palette.length === 0}
          >
            <BookmarkIcon /> {t("photo.save")}
          </button>
        </div>
      </div>
    </div>
  );
}
