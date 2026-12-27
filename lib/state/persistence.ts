import { EXAMPLE_RESUME } from "@/lib/resume/example";
import type { ThemeColorscheme } from "@/lib/themes/colorschemes";
import {
  THEMES,
  getDefaultColors,
  getDefaultFontId,
} from "@/lib/themes/registry";
import type { AppSettings, ExportSettings, ThemeSettings } from "./types";

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export const STORAGE_KEYS = {
  content: "mdcv:content:v1",
  themeSettings: "mdcv:theme-settings:v1",
  exportSettings: "mdcv:export-settings:v1",
  appSettings: "mdcv:app-settings:v1",
} as const;

export const DEFAULT_EXPORT_SETTINGS: ExportSettings = { pageSize: "A4" };
export const DEFAULT_APP_SETTINGS: AppSettings = { appAppearance: "light" };

const defaultTheme = THEMES[0];

export const DEFAULT_THEME_SETTINGS: ThemeSettings = {
  themeId: defaultTheme.id,
  colors: getDefaultColors(defaultTheme),
  fontId: getDefaultFontId(defaultTheme),
};

export interface ThemeSettingsValidation {
  defaults: ThemeSettings;
  isValid: (value: unknown) => boolean;
  normalize?: (value: unknown) => ThemeSettings;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function cloneThemeSettings(settings: ThemeSettings): ThemeSettings {
  return {
    themeId: settings.themeId,
    colors: { ...settings.colors },
    fontId: settings.fontId,
  };
}

const DEFAULT_THEME_VALIDATION: ThemeSettingsValidation = {
  defaults: DEFAULT_THEME_SETTINGS,
  isValid: (value) =>
    isRecord(value) &&
    typeof value.themeId === "string" &&
    value.themeId.length > 0 &&
    isRecord(value.colors) &&
    typeof value.fontId === "string" &&
    value.fontId.length > 0,
};

function resolveStorage(storage?: StorageLike | null): StorageLike | null {
  if (storage !== undefined) {
    return storage;
  }

  if (typeof window === "undefined") {
    return null;
  }

  try {
    return window.localStorage ?? null;
  } catch {
    return null;
  }
}

function readItem(store: StorageLike, key: string): string | null {
  try {
    return store.getItem(key);
  } catch {
    return null;
  }
}

function writeItem(store: StorageLike, key: string, value: string): boolean {
  try {
    store.setItem(key, value);

    return true;
  } catch {
    // Storage can be blocked or full; keep the app usable in memory.
    return false;
  }
}

function parseJson(raw: string | null): unknown {
  if (raw === null) {
    return null;
  }

  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function loadContent(storage?: StorageLike | null): string {
  const store = resolveStorage(storage);

  if (!store) {
    return EXAMPLE_RESUME;
  }

  const raw = readItem(store, STORAGE_KEYS.content);

  if (raw === null) {
    // First load: seed the example resume constant.
    writeItem(
      store,
      STORAGE_KEYS.content,
      JSON.stringify({ markdown: EXAMPLE_RESUME }),
    );

    return EXAMPLE_RESUME;
  }

  const parsed = parseJson(raw);

  if (isRecord(parsed) && typeof parsed.markdown === "string") {
    return parsed.markdown;
  }

  return EXAMPLE_RESUME;
}

export function saveContent(
  markdown: string,
  storage?: StorageLike | null,
): boolean {
  const store = resolveStorage(storage);

  if (!store) {
    return false;
  }

  return writeItem(store, STORAGE_KEYS.content, JSON.stringify({ markdown }));
}

export function loadExportSettings(
  storage?: StorageLike | null,
): ExportSettings {
  const store = resolveStorage(storage);
  const fallback = { ...DEFAULT_EXPORT_SETTINGS };

  if (!store) {
    return fallback;
  }

  const parsed = parseJson(readItem(store, STORAGE_KEYS.exportSettings));

  if (
    isRecord(parsed) &&
    (parsed.pageSize === "A4" || parsed.pageSize === "Letter")
  ) {
    return { pageSize: parsed.pageSize };
  }

  return fallback;
}

export function saveExportSettings(
  settings: ExportSettings,
  storage?: StorageLike | null,
): boolean {
  const store = resolveStorage(storage);

  if (!store) {
    return false;
  }

  return writeItem(
    store,
    STORAGE_KEYS.exportSettings,
    JSON.stringify({ pageSize: settings.pageSize }),
  );
}

export function loadAppSettings(storage?: StorageLike | null): AppSettings {
  const store = resolveStorage(storage);
  const fallback = { ...DEFAULT_APP_SETTINGS };

  if (!store) {
    return fallback;
  }

  const parsed = parseJson(readItem(store, STORAGE_KEYS.appSettings));

  if (
    isRecord(parsed) &&
    (parsed.appAppearance === "light" || parsed.appAppearance === "dark")
  ) {
    return { appAppearance: parsed.appAppearance };
  }

  return fallback;
}

export function saveAppSettings(
  settings: AppSettings,
  storage?: StorageLike | null,
): boolean {
  const store = resolveStorage(storage);

  if (!store) {
    return false;
  }

  return writeItem(
    store,
    STORAGE_KEYS.appSettings,
    JSON.stringify({ appAppearance: settings.appAppearance }),
  );
}

export function loadThemeSettings(
  storage?: StorageLike | null,
  validation: ThemeSettingsValidation = DEFAULT_THEME_VALIDATION,
): ThemeSettings {
  const store = resolveStorage(storage);
  const fallback = cloneThemeSettings(validation.defaults);

  if (!store) {
    return fallback;
  }

  const parsed = parseJson(readItem(store, STORAGE_KEYS.themeSettings));

  if (validation.normalize) {
    return validation.normalize(parsed);
  }

  if (
    validation.isValid(parsed) &&
    isRecord(parsed) &&
    isRecord(parsed.colors)
  ) {
    return {
      themeId: parsed.themeId as string,
      colors: parsed.colors as unknown as ThemeColorscheme,
      fontId: parsed.fontId as string,
    };
  }

  return fallback;
}

export function saveThemeSettings(
  settings: ThemeSettings,
  storage?: StorageLike | null,
): boolean {
  const store = resolveStorage(storage);

  if (!store) {
    return false;
  }

  return writeItem(
    store,
    STORAGE_KEYS.themeSettings,
    JSON.stringify({
      themeId: settings.themeId,
      colors: { ...settings.colors },
      fontId: settings.fontId,
    }),
  );
}
