import { type Hsl, normalizeHue } from "./color";
import { HARMONIES, type HarmonyId } from "./harmonies";

export type SavedPalette = {
  id: string;
  colors: string[];
  harmony: HarmonyId | null;
  shares?: number[];
  source?: "photo";
  base?: Hsl;
  createdAt: number;
};

const HARMONY_IDS = new Set<HarmonyId>(HARMONIES.map((item) => item.id));
const HEX_RE = /^#[0-9A-F]{6}$/i;

export function isHarmonyId(value: unknown): value is HarmonyId {
  return typeof value === "string" && HARMONY_IDS.has(value as HarmonyId);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function normalizeHex(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const hex = value.trim().toUpperCase();
  const normalized = hex.startsWith("#") ? hex : `#${hex}`;
  return HEX_RE.test(normalized) ? normalized : null;
}

function normalizeBase(value: unknown): Hsl | undefined {
  if (!isRecord(value)) return undefined;
  const { h, s, l } = value;
  if (
    typeof h !== "number" ||
    typeof s !== "number" ||
    typeof l !== "number" ||
    !Number.isFinite(h) ||
    !Number.isFinite(s) ||
    !Number.isFinite(l)
  ) {
    return undefined;
  }
  return {
    h: normalizeHue(h),
    s: Math.min(100, Math.max(0, s)),
    l: Math.min(100, Math.max(0, l)),
  };
}

function normalizeShares(value: unknown, length: number): number[] | undefined {
  if (!Array.isArray(value)) return undefined;
  const shares = value
    .slice(0, length)
    .map((item) =>
      typeof item === "number" && Number.isFinite(item) && item >= 0 ? item : 0,
    );
  if (shares.length !== length) return undefined;
  const total = shares.reduce((sum, item) => sum + item, 0);
  if (total <= 0) return undefined;
  return shares.map((item) => item / total);
}

function normalizeSavedPalette(value: unknown): SavedPalette | null {
  if (!isRecord(value)) return null;

  const id =
    typeof value.id === "string" && value.id.trim().length > 0
      ? value.id
      : null;
  if (!id) return null;

  const rawColors = Array.isArray(value.colors) ? value.colors : [];
  const colors = rawColors
    .map(normalizeHex)
    .filter((color): color is string => color !== null);
  if (colors.length === 0) return null;

  const source = value.source === "photo" ? "photo" : undefined;
  const harmony = isHarmonyId(value.harmony) ? value.harmony : null;
  if (source !== "photo" && harmony === null) {
    // Old/invalid records should have a harmony; skip unknown shape.
    return null;
  }

  const createdAt =
    typeof value.createdAt === "number" && Number.isFinite(value.createdAt)
      ? value.createdAt
      : Date.now();

  const base = normalizeBase(value.base);
  const shares =
    source === "photo"
      ? normalizeShares(value.shares, colors.length)
      : undefined;

  return {
    id,
    colors,
    harmony: source === "photo" ? null : harmony,
    ...(shares ? { shares } : {}),
    ...(source ? { source } : {}),
    ...(base ? { base } : {}),
    createdAt,
  };
}

export function normalizeSavedPalettes(value: unknown): SavedPalette[] {
  if (!Array.isArray(value)) return [];
  return value
    .map(normalizeSavedPalette)
    .filter((item): item is SavedPalette => item !== null);
}

export function normalizeHarmony(
  value: unknown,
  fallback: HarmonyId = "complementary",
): HarmonyId {
  return isHarmonyId(value) ? value : fallback;
}
