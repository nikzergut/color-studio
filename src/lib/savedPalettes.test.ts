import { describe, expect, it } from "vitest";
import {
  isHarmonyId,
  normalizeHarmony,
  normalizeSavedPalettes,
} from "./savedPalettes";

describe("isHarmonyId", () => {
  it("accepts known harmony ids", () => {
    expect(isHarmonyId("complementary")).toBe(true);
    expect(isHarmonyId("monochromatic")).toBe(true);
  });

  it("rejects unknown values", () => {
    expect(isHarmonyId("photo")).toBe(false);
    expect(isHarmonyId(null)).toBe(false);
    expect(isHarmonyId(42)).toBe(false);
  });
});

describe("normalizeHarmony", () => {
  it("returns known harmony ids", () => {
    expect(normalizeHarmony("triadic")).toBe("triadic");
  });

  it("falls back for invalid values", () => {
    expect(normalizeHarmony("bogus")).toBe("complementary");
    expect(normalizeHarmony(undefined, "analogous")).toBe("analogous");
  });
});

describe("normalizeSavedPalettes", () => {
  it("returns empty array for non-array input", () => {
    expect(normalizeSavedPalettes(null)).toEqual([]);
    expect(normalizeSavedPalettes({})).toEqual([]);
    expect(normalizeSavedPalettes("oops")).toEqual([]);
  });

  it("keeps valid harmony palettes", () => {
    const result = normalizeSavedPalettes([
      {
        id: "1",
        colors: ["#ff0000", "#00ff00"],
        harmony: "complementary",
        base: { h: 0, s: 100, l: 50 },
        createdAt: 100,
      },
    ]);

    expect(result).toEqual([
      {
        id: "1",
        colors: ["#FF0000", "#00FF00"],
        harmony: "complementary",
        base: { h: 0, s: 100, l: 50 },
        createdAt: 100,
      },
    ]);
  });

  it("keeps valid photo palettes with normalized shares", () => {
    const result = normalizeSavedPalettes([
      {
        id: "p1",
        colors: ["#112233", "#445566"],
        harmony: null,
        source: "photo",
        shares: [3, 1],
        createdAt: 200,
      },
    ]);

    expect(result).toHaveLength(1);
    expect(result[0].source).toBe("photo");
    expect(result[0].harmony).toBeNull();
    expect(result[0].shares?.[0]).toBeCloseTo(0.75, 5);
    expect(result[0].shares?.[1]).toBeCloseTo(0.25, 5);
  });

  it("drops invalid entries and malformed fields", () => {
    const result = normalizeSavedPalettes([
      null,
      { id: "", colors: ["#fff"] },
      { id: "bad-colors", colors: ["nope", 123], harmony: "triadic" },
      { id: "bad-shape", harmony: "triadic" },
      {
        id: "ok",
        colors: ["#abcdef", "bad", "#123456"],
        harmony: "square",
        createdAt: 123,
        base: { h: -10, s: 120, l: -5 },
      },
    ]);

    expect(result).toEqual([
      {
        id: "ok",
        colors: ["#ABCDEF", "#123456"],
        harmony: "square",
        createdAt: 123,
        base: { h: 350, s: 100, l: 0 },
      },
    ]);
  });

  it("drops harmony palettes with unknown harmony", () => {
    expect(
      normalizeSavedPalettes([
        { id: "x", colors: ["#000000"], harmony: "unknown", createdAt: 1 },
      ]),
    ).toEqual([]);
  });

  it("normalizes old harmony records without base/shares/source", () => {
    const result = normalizeSavedPalettes([
      {
        id: "old",
        colors: ["#AABBCC"],
        harmony: "analogous",
        createdAt: 42,
      },
    ]);
    expect(result[0]).toEqual({
      id: "old",
      colors: ["#AABBCC"],
      harmony: "analogous",
      createdAt: 42,
    });
  });
});
