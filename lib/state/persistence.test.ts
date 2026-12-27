import { describe, expect, it } from "vitest";
import { EXAMPLE_RESUME } from "@/lib/resume/example";
import type { ThemeColorscheme } from "@/lib/themes/colorschemes";
import {
  DEFAULT_APP_SETTINGS,
  DEFAULT_EXPORT_SETTINGS,
  DEFAULT_THEME_SETTINGS,
  STORAGE_KEYS,
  loadAppSettings,
  loadContent,
  loadExportSettings,
  loadThemeSettings,
  saveAppSettings,
  saveContent,
  saveExportSettings,
  saveThemeSettings,
  type StorageLike,
  type ThemeSettingsValidation,
} from "./persistence";
import type { ThemeSettings } from "./types";

class MemoryStorage implements StorageLike {
  data = new Map<string, string>();
  getItem(key: string) {
    return this.data.has(key) ? (this.data.get(key) as string) : null;
  }
  setItem(key: string, value: string) {
    this.data.set(key, value);
  }
}

const CUSTOM_COLORS: ThemeColorscheme = {
  paper: "#FFFFFF",
  ink: "#0F172A",
  muted: "#334155",
  accent: "#6D28D9",
  rule: "#CBD5E1",
  link: "#2563EB",
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isThemeSettings(value: unknown): value is ThemeSettings {
  if (!isRecord(value) || !isRecord(value.colors)) {
    return false;
  }

  return (
    typeof value.themeId === "string" &&
    typeof value.fontId === "string" &&
    ["paper", "ink", "muted", "accent", "rule", "link"].every(
      (token) =>
        typeof (value.colors as Record<string, unknown>)[token] === "string",
    )
  );
}

const themeValidation: ThemeSettingsValidation = {
  defaults: DEFAULT_THEME_SETTINGS,
  isValid: isThemeSettings,
  normalize: (value) =>
    isThemeSettings(value)
      ? {
          themeId: value.themeId,
          colors: { ...value.colors },
          fontId: value.fontId,
        }
      : {
          ...DEFAULT_THEME_SETTINGS,
          colors: { ...DEFAULT_THEME_SETTINGS.colors },
        },
};

describe("persistence", () => {
  it("seeds the example resume on empty storage and writes the content key", () => {
    const storage = new MemoryStorage();

    expect(loadContent(storage)).toBe(EXAMPLE_RESUME);

    expect(JSON.parse(storage.getItem(STORAGE_KEYS.content) as string)).toEqual(
      {
        markdown: EXAMPLE_RESUME,
      },
    );

    expect(loadThemeSettings(storage, themeValidation)).toEqual(
      DEFAULT_THEME_SETTINGS,
    );

    expect(loadExportSettings(storage)).toEqual(DEFAULT_EXPORT_SETTINGS);
    expect(loadAppSettings(storage)).toEqual(DEFAULT_APP_SETTINGS);
  });

  it("restores saved content, editable theme colors, export, and appearance on reload", () => {
    const storage = new MemoryStorage();

    expect(saveContent("# Saved\n\nHello", storage)).toBe(true);

    saveThemeSettings(
      { themeId: "classic", colors: CUSTOM_COLORS, fontId: "tinos" },
      storage,
    );

    saveExportSettings({ pageSize: "Letter" }, storage);
    saveAppSettings({ appAppearance: "dark" }, storage);

    expect(loadContent(storage)).toBe("# Saved\n\nHello");

    expect(loadThemeSettings(storage, themeValidation)).toEqual({
      themeId: "classic",
      colors: CUSTOM_COLORS,
      fontId: "tinos",
    });

    expect(
      JSON.parse(storage.getItem(STORAGE_KEYS.themeSettings) as string),
    ).toEqual({
      themeId: "classic",
      colors: CUSTOM_COLORS,
      fontId: "tinos",
    });

    expect(loadExportSettings(storage)).toEqual({ pageSize: "Letter" });
    expect(loadAppSettings(storage)).toEqual({ appAppearance: "dark" });
  });

  it("falls back to defaults independently per slice when settings are corrupted", () => {
    const storage = new MemoryStorage();

    saveContent("# Keep me", storage);

    saveThemeSettings(
      { themeId: "classic", colors: CUSTOM_COLORS, fontId: "tinos" },
      storage,
    );

    saveExportSettings({ pageSize: "Letter" }, storage);
    saveAppSettings({ appAppearance: "dark" }, storage);

    // Corrupt only the export slice.
    storage.setItem(
      STORAGE_KEYS.exportSettings,
      JSON.stringify({ pageSize: "Tabloid" }),
    );

    expect(loadExportSettings(storage)).toEqual(DEFAULT_EXPORT_SETTINGS);

    expect(loadThemeSettings(storage, themeValidation)).toEqual({
      themeId: "classic",
      colors: CUSTOM_COLORS,
      fontId: "tinos",
    });

    expect(loadAppSettings(storage)).toEqual({ appAppearance: "dark" });
    expect(loadContent(storage)).toBe("# Keep me");

    // Corrupt only the theme slice and make the app slice invalid JSON.
    storage.setItem(
      STORAGE_KEYS.themeSettings,
      JSON.stringify({ themeId: "nope" }),
    );

    storage.setItem(STORAGE_KEYS.appSettings, "{not json");

    expect(loadThemeSettings(storage, themeValidation)).toEqual(
      DEFAULT_THEME_SETTINGS,
    );

    expect(loadAppSettings(storage)).toEqual(DEFAULT_APP_SETTINGS);
    expect(loadExportSettings(storage)).toEqual(DEFAULT_EXPORT_SETTINGS);
    expect(loadContent(storage)).toBe("# Keep me");
  });

  it("falls back to the example for corrupted content", () => {
    const storage = new MemoryStorage();

    storage.setItem(STORAGE_KEYS.content, JSON.stringify({ markdown: 42 }));
    expect(loadContent(storage)).toBe(EXAMPLE_RESUME);
    storage.setItem(STORAGE_KEYS.content, "not-json");
    expect(loadContent(storage)).toBe(EXAMPLE_RESUME);
  });

  it("returns defaults and ignores writes when storage throws", () => {
    const storage: StorageLike = {
      getItem() {
        throw new Error("blocked");
      },
      setItem() {
        throw new Error("quota exceeded");
      },
    };

    expect(loadContent(storage)).toBe(EXAMPLE_RESUME);

    expect(loadThemeSettings(storage, themeValidation)).toEqual(
      DEFAULT_THEME_SETTINGS,
    );

    expect(loadExportSettings(storage)).toEqual(DEFAULT_EXPORT_SETTINGS);
    expect(loadAppSettings(storage)).toEqual(DEFAULT_APP_SETTINGS);
    expect(saveContent("# Keep", storage)).toBe(false);

    expect(
      saveThemeSettings(
        { themeId: "classic", colors: CUSTOM_COLORS, fontId: "tinos" },
        storage,
      ),
    ).toBe(false);

    expect(saveExportSettings({ pageSize: "Letter" }, storage)).toBe(false);
    expect(saveAppSettings({ appAppearance: "dark" }, storage)).toBe(false);
  });
});
