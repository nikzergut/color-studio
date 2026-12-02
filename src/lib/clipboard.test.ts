import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("@tauri-apps/plugin-clipboard-manager", () => ({
  writeText: vi.fn().mockRejectedValue(new Error("no tauri")),
}));

import { copyToClipboard } from "./clipboard";

afterEach(() => {
  vi.restoreAllMocks();
});

describe("copyToClipboard", () => {
  it("uses navigator.clipboard when available", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText },
      configurable: true,
    });

    await expect(copyToClipboard("#ff0000")).resolves.toBe(true);
    expect(writeText).toHaveBeenCalledWith("#ff0000");
  });

  it("returns false when all strategies fail", async () => {
    Object.defineProperty(navigator, "clipboard", {
      value: undefined,
      configurable: true,
    });
    // execCommand fallback
    document.execCommand = vi.fn(
      () => false,
    ) as unknown as typeof document.execCommand;

    await expect(copyToClipboard("x")).resolves.toBe(false);
  });
});
