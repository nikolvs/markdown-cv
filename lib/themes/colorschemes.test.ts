import { describe, expect, it } from "vitest";
import { THEMES, getDefaultColors } from "./registry";
import {
  COLORSCHEME_TOKENS,
  MIN_CONTRAST,
  colorschemeContrastRatios,
  isGreenColor,
  normalizeColorschemeTokens,
  validateColorscheme,
} from "./colorschemes";

describe("per-theme editable colorschemes", () => {
  it("every theme exposes valid default values for all six tokens with contrast and no green", () => {
    expect(THEMES.length).toBeGreaterThanOrEqual(3);

    for (const theme of THEMES) {
      expect(theme).not.toHaveProperty("colorschemes");
      const colors = getDefaultColors(theme);

      for (const token of COLORSCHEME_TOKENS) {
        expect(colors[token], `${theme.id}/${token}`).toMatch(
          /^#[0-9a-fA-F]{6}$/,
        );

        expect(isGreenColor(colors[token])).toBe(false);
      }

      expect(validateColorscheme(colors)).toEqual([]);
      const ratios = colorschemeContrastRatios(colors);

      expect(ratios.ink).toBeGreaterThanOrEqual(MIN_CONTRAST.ink);
      expect(ratios.muted).toBeGreaterThanOrEqual(MIN_CONTRAST.muted);
      expect(ratios.accent).toBeGreaterThanOrEqual(MIN_CONTRAST.accent);
      expect(ratios.link).toBeGreaterThanOrEqual(MIN_CONTRAST.link);
    }
  });

  it("validates palettes and rejects green, invalid hex, and low contrast", () => {
    const defaults = getDefaultColors(THEMES[0]);

    expect(validateColorscheme({ ...defaults, accent: "#6D28D9" })).toEqual([]);
    expect(validateColorscheme({ ...defaults, rule: "#CBD5E1" })).toEqual([]);

    expect(
      validateColorscheme({ ...defaults, ink: "not-a-color" }).join(" "),
    ).toMatch(/valid hex/i);

    expect(validateColorscheme({ ...defaults, ink: "#FFF" }).join(" ")).toMatch(
      /valid hex/i,
    );

    expect(
      validateColorscheme({ ...defaults, accent: "#16A34A" }).join(" "),
    ).toMatch(/green/i);

    expect(
      validateColorscheme({ ...defaults, accent: "#003300" }).join(" "),
    ).toMatch(/green/i);

    expect(
      validateColorscheme({ ...defaults, muted: "#BBBBBB" }).join(" "),
    ).toMatch(/contrast/i);

    expect(
      validateColorscheme({ ...defaults, paper: "#111827" }).join(" "),
    ).toMatch(/contrast/i);
  });

  it("normalizes persisted tokens with per-token fallback and full-palette fallback", () => {
    const defaults = getDefaultColors(THEMES[0]);

    const partial = normalizeColorschemeTokens(
      { muted: "nope", rule: "#123456", accent: "#16A34A" },
      defaults,
    );

    expect(partial).toEqual({ ...defaults, rule: "#123456" });

    // Valid hex tokens that fail contrast together fall back to the full default palette.
    const lowContrast = normalizeColorschemeTokens(
      { ink: "#DDDDDD" },
      defaults,
    );

    expect(lowContrast).toEqual(defaults);

    expect(normalizeColorschemeTokens(null, defaults)).toEqual(defaults);
  });

  it("detects forbidden green values", () => {
    expect(isGreenColor("#2E7D32")).toBe(true);
    expect(isGreenColor("#16A34A")).toBe(true);
    expect(isGreenColor("#003300")).toBe(true);
    expect(isGreenColor("#2563EB")).toBe(false);
    expect(isGreenColor("#111827")).toBe(false);
    expect(isGreenColor("#FFFFFF")).toBe(false);
  });
});
