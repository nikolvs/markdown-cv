import { describe, expect, it } from "vitest";
import { EXAMPLE_RESUME } from "@/lib/resume/example";
import {
  STORAGE_KEYS,
  loadContent,
  saveAppSettings,
  saveContent,
  saveExportSettings,
  saveThemeSettings,
  type StorageLike,
} from "@/lib/state/persistence";
import type { ThemeColorscheme } from "@/lib/themes/colorschemes";
import { restoreExampleContent } from "./restore-example";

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

function seed(storage: MemoryStorage) {
  saveContent("# Custom content", storage);

  saveThemeSettings(
    { themeId: "classic", colors: CUSTOM_COLORS, fontId: "tinos" },
    storage,
  );

  saveExportSettings({ pageSize: "Letter" }, storage);
  saveAppSettings({ appAppearance: "dark" }, storage);

  return {
    theme: storage.getItem(STORAGE_KEYS.themeSettings),
    export: storage.getItem(STORAGE_KEYS.exportSettings),
    app: storage.getItem(STORAGE_KEYS.appSettings),
  };
}

describe("restore example action", () => {
  it("replaces only content and leaves customized colors/settings keys unchanged", () => {
    const storage = new MemoryStorage();
    const settingsBefore = seed(storage);

    expect(restoreExampleContent(storage)).toBe(EXAMPLE_RESUME);

    expect(loadContent(storage)).toBe(EXAMPLE_RESUME);

    expect(JSON.parse(storage.getItem(STORAGE_KEYS.content) as string)).toEqual(
      {
        markdown: EXAMPLE_RESUME,
      },
    );

    expect(storage.getItem(STORAGE_KEYS.themeSettings)).toBe(
      settingsBefore.theme,
    );

    expect(storage.getItem(STORAGE_KEYS.exportSettings)).toBe(
      settingsBefore.export,
    );

    expect(storage.getItem(STORAGE_KEYS.appSettings)).toBe(settingsBefore.app);
  });
});
