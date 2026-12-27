import { describe, expect, it } from "vitest";
import type { ThemeColorscheme } from "@/lib/themes/colorschemes";
import { THEMES, getDefaultColors } from "@/lib/themes/registry";
import {
  STORAGE_KEYS,
  loadAppSettings,
  loadExportSettings,
  saveAppSettings,
  saveExportSettings,
  saveThemeSettings,
  type StorageLike,
} from "./persistence";
import {
  changeFont,
  changeTheme,
  getDefaultThemeSettings,
  loadThemeSettingsState,
  normalizeThemeSettings,
  updateThemeColors,
} from "./theme-settings";

class MemoryStorage implements StorageLike {
  data = new Map<string, string>();
  getItem(key: string) {
    return this.data.has(key) ? (this.data.get(key) as string) : null;
  }
  setItem(key: string, value: string) {
    this.data.set(key, value);
  }
}

const classic = THEMES.find((t) => t.id === "classic")!;
const modern = THEMES.find((t) => t.id === "modern")!;
const compact = THEMES.find((t) => t.id === "compact")!;

const CUSTOM_COLORS: ThemeColorscheme = {
  paper: "#FFFFFF",
  ink: "#0F172A",
  muted: "#334155",
  accent: "#6D28D9",
  rule: "#CBD5E1",
  link: "#2563EB",
};

describe("theme settings state and validation", () => {
  it("defaults to the first theme with default colors and font", () => {
    const defaults = getDefaultThemeSettings();

    expect(defaults).toEqual({
      themeId: classic.id,
      colors: getDefaultColors(classic),
      fontId: classic.defaultFontId,
    });
  });

  it("accepts valid color edits and rejects unsupported theme, font, and color values", () => {
    const start = {
      themeId: "classic",
      colors: { ...getDefaultColors(classic), accent: "#1E40AF" },
      fontId: "tinos",
    };

    expect(changeTheme(start, "does-not-exist")).toEqual(start);
    expect(changeTheme(start, 42)).toEqual(start);

    expect(changeFont(start, "carlito")).toEqual({
      ...start,
      fontId: "carlito",
    });

    expect(changeFont(start, "not-a-font")).toEqual(start);

    const validEdit = updateThemeColors(start, {
      ...start.colors,
      accent: "#6d28d9",
    });

    expect(validEdit.error).toBeNull();
    expect(validEdit.settings.colors.accent).toBe("#6D28D9");
    expect(validEdit.settings.colors.ink).toBe(start.colors.ink);

    for (const bad of ["oops", "#FFF", "#GGGGGG"]) {
      const res = updateThemeColors(start, { ...start.colors, accent: bad });

      expect(res.error).toMatch(/valid 6-digit hex/i);
      expect(res.settings).toEqual(start);
    }

    const green = updateThemeColors(start, {
      ...start.colors,
      accent: "#16A34A",
    });

    expect(green.error).toMatch(/green/i);
    expect(green.settings).toEqual(start);

    const lowContrast = updateThemeColors(start, {
      ...start.colors,
      muted: "#BBBBBB",
    });

    expect(lowContrast.error).toMatch(/contrast/i);
    expect(lowContrast.settings).toEqual(start);
  });

  it("accepts a dark paper/ink palette as one valid edit", () => {
    const start = getDefaultThemeSettings();
    const dark = updateThemeColors(start, {
      paper: "#0f172a",
      ink: "#f8fafc",
      muted: "#cbd5e1",
      accent: "#93c5fd",
      rule: "#334155",
      link: "#60a5fa",
    });

    expect(dark.error).toBeNull();

    expect(dark.settings.colors).toEqual({
      paper: "#0F172A",
      ink: "#F8FAFC",
      muted: "#CBD5E1",
      accent: "#93C5FD",
      rule: "#334155",
      link: "#60A5FA",
    });

    const invalid = updateThemeColors(start, {
      ...start.colors,
      paper: "#0F172A",
    });

    expect(invalid.error).toMatch(/contrast/i);
    expect(invalid.settings).toEqual(start);
  });

  it("accepts supported font changes within the active theme", () => {
    const start = getDefaultThemeSettings();

    expect(changeFont(start, "tinos")).toEqual({ ...start, fontId: "tinos" });
    expect(changeFont(start, "not-owned")).toEqual(start);
  });

  it("falls back to documented defaults for missing or invalid persisted values", () => {
    const defaults = getDefaultThemeSettings();

    expect(normalizeThemeSettings(null)).toEqual(defaults);

    expect(
      normalizeThemeSettings({
        themeId: "unknown",
        colors: CUSTOM_COLORS,
        fontId: "nope",
      }),
    ).toEqual(defaults);

    // Valid theme, invalid font + invalid tokens -> theme defaults per invalid field.
    expect(
      normalizeThemeSettings({
        themeId: "modern",
        colors: {
          ...getDefaultColors(modern),
          muted: "bad",
          accent: "#16A34A",
        },
        fontId: "not-a-font",
      }),
    ).toEqual({
      themeId: modern.id,
      colors: getDefaultColors(modern),
      fontId: modern.defaultFontId,
    });

    // Valid theme + one valid custom token: valid token preserved, invalid token falls back.
    expect(
      normalizeThemeSettings({
        themeId: "classic",
        colors: {
          ...getDefaultColors(classic),
          accent: "#6D28D9",
          muted: "bad",
        },
        fontId: "not-a-font",
      }),
    ).toEqual({
      themeId: "classic",
      colors: { ...getDefaultColors(classic), accent: "#6D28D9" },
      fontId: classic.defaultFontId,
    });

    // Valid hex tokens that break contrast together fall back to full theme defaults.
    expect(
      normalizeThemeSettings({
        themeId: "classic",
        colors: { ...getDefaultColors(classic), muted: "#DDDDDD" },
        fontId: "tinos",
      }),
    ).toEqual({
      themeId: "classic",
      colors: getDefaultColors(classic),
      fontId: "tinos",
    });
  });

  it("loads corrupted persisted theme settings with per-token defaults", () => {
    const storage = new MemoryStorage();

    storage.setItem(
      STORAGE_KEYS.themeSettings,
      JSON.stringify({
        themeId: "compact",
        colors: {
          ...getDefaultColors(compact),
          accent: "#6D28D9",
          ink: "bogus",
        },
        fontId: "bogus",
      }),
    );

    expect(loadThemeSettingsState(storage)).toEqual({
      themeId: compact.id,
      colors: { ...getDefaultColors(compact), accent: "#6D28D9" },
      fontId: compact.defaultFontId,
    });

    storage.setItem(STORAGE_KEYS.themeSettings, "{broken json");
    expect(loadThemeSettingsState(storage)).toEqual(getDefaultThemeSettings());
  });

  it("persists custom colors and reloads them", () => {
    const storage = new MemoryStorage();

    expect(
      saveThemeSettings(
        { themeId: "classic", colors: CUSTOM_COLORS, fontId: "gelasio" },
        storage,
      ),
    ).toBe(true);

    expect(loadThemeSettingsState(storage)).toEqual({
      themeId: "classic",
      colors: CUSTOM_COLORS,
      fontId: "gelasio",
    });
  });

  it("theme switching resets colors and font but preserves export settings and app appearance", () => {
    const storage = new MemoryStorage();
    const initial = {
      themeId: "classic",
      colors: CUSTOM_COLORS,
      fontId: "tinos",
    };

    saveThemeSettings(initial, storage);
    saveExportSettings({ pageSize: "Letter" }, storage);
    saveAppSettings({ appAppearance: "dark" }, storage);

    const exportBefore = storage.getItem(STORAGE_KEYS.exportSettings);
    const appBefore = storage.getItem(STORAGE_KEYS.appSettings);

    const switched = changeTheme(initial, "modern");

    expect(switched).toEqual({
      themeId: "modern",
      colors: getDefaultColors(modern),
      fontId: modern.defaultFontId,
    });

    saveThemeSettings(switched, storage);

    expect(loadThemeSettingsState(storage)).toEqual(switched);
    expect(loadExportSettings(storage)).toEqual({ pageSize: "Letter" });
    expect(loadAppSettings(storage)).toEqual({ appAppearance: "dark" });
    expect(storage.getItem(STORAGE_KEYS.exportSettings)).toBe(exportBefore);
    expect(storage.getItem(STORAGE_KEYS.appSettings)).toBe(appBefore);
  });
});
