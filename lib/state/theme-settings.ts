import type { FontId } from "@/lib/pdf/fonts";
import {
  COLORSCHEME_TOKENS,
  isGreenColor,
  normalizeColorschemeTokens,
  normalizeHexColor,
  validateColorscheme,
  type ThemeColorscheme,
} from "@/lib/themes/colorschemes";
import {
  THEMES,
  getDefaultColors,
  getDefaultFontId,
  getThemeById,
  isFontInTheme,
  isThemeId,
} from "@/lib/themes/registry";
import {
  loadThemeSettings,
  type StorageLike,
  type ThemeSettingsValidation,
} from "./persistence";
import type { ThemeSettings } from "./types";

export function getDefaultThemeSettings(): ThemeSettings {
  const theme = THEMES[0];

  return {
    themeId: theme.id,
    colors: getDefaultColors(theme),
    fontId: getDefaultFontId(theme),
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/**
 * Validates persisted/selected theme settings against the active theme.
 * - Unknown theme -> default theme + its defaults.
 * - Unknown colorscheme tokens -> active theme default per token (or full default palette
 *   if the resulting palette fails contrast).
 * - Unknown font -> active theme default font.
 */
export function normalizeThemeSettings(value: unknown): ThemeSettings {
  const defaults = getDefaultThemeSettings();

  if (!isRecord(value)) {
    return defaults;
  }

  // Unknown/missing theme falls back to the first available theme and all its defaults.
  if (!isThemeId(value.themeId)) {
    return defaults;
  }

  const theme = getThemeById(value.themeId);

  if (!theme) {
    return defaults;
  }

  const colors: ThemeColorscheme = normalizeColorschemeTokens(
    value.colors,
    getDefaultColors(theme),
  );
  const fontId: FontId = isFontInTheme(theme, value.fontId)
    ? value.fontId
    : getDefaultFontId(theme);

  return { themeId: theme.id, colors, fontId };
}

export const themeSettingsValidation: ThemeSettingsValidation = {
  defaults: getDefaultThemeSettings(),
  isValid: (value) =>
    isRecord(value) &&
    typeof value.themeId === "string" &&
    isRecord(value.colors) &&
    typeof value.fontId === "string",
  normalize: normalizeThemeSettings,
};

export function loadThemeSettingsState(
  storage?: StorageLike | null,
): ThemeSettings {
  return loadThemeSettings(storage, themeSettingsValidation);
}

/** Accepts only supported theme ids; switching resets colors and font to the new theme defaults. */
export function changeTheme(
  settings: ThemeSettings,
  nextThemeId: unknown,
): ThemeSettings {
  if (!isThemeId(nextThemeId)) {
    return settings;
  }

  const current = normalizeThemeSettings(settings);

  if (current.themeId === nextThemeId) {
    return current;
  }

  const theme = getThemeById(nextThemeId);

  if (!theme) {
    return current;
  }

  return {
    themeId: theme.id,
    colors: getDefaultColors(theme),
    fontId: getDefaultFontId(theme),
  };
}

export interface ThemeColorUpdateResult {
  settings: ThemeSettings;
  error: string | null;
}

/** Validates a full palette edit (e.g. a dark background with light text) as one unit. */
export function updateThemeColors(
  settings: ThemeSettings,
  nextColors: ThemeColorscheme,
): ThemeColorUpdateResult {
  const current = normalizeThemeSettings(settings);
  const theme = getThemeById(current.themeId);

  if (!theme) {
    return { settings: current, error: "The selected theme is unavailable." };
  }

  const normalized: ThemeColorscheme = { ...nextColors };

  for (const token of COLORSCHEME_TOKENS) {
    const raw = nextColors[token];
    const value = typeof raw === "string" ? normalizeHexColor(raw) : null;

    if (!value) {
      return {
        settings: current,
        error: "Enter a valid 6-digit hex color like #2563EB.",
      };
    }

    if (isGreenColor(value)) {
      return {
        settings: current,
        error: "Green is not allowed. Use blue or another non-green color.",
      };
    }

    normalized[token] = value;
  }

  const issues = validateColorscheme(normalized);

  if (issues.length > 0) {
    return { settings: current, error: issues[0] };
  }

  return { settings: { ...current, colors: normalized }, error: null };
}

/** Accepts only font families owned by the active theme. */
export function changeFont(
  settings: ThemeSettings,
  nextFontId: unknown,
): ThemeSettings {
  const current = normalizeThemeSettings(settings);
  const theme = getThemeById(current.themeId);

  if (!theme || !isFontInTheme(theme, nextFontId)) {
    return current;
  }

  return { ...current, fontId: nextFontId };
}

export function resolveActiveTheme(settings: ThemeSettings) {
  const normalized = normalizeThemeSettings(settings);
  const theme = getThemeById(normalized.themeId);

  if (!theme) {
    throw new Error("No default theme registered");
  }

  const fontId: FontId = isFontInTheme(theme, normalized.fontId)
    ? normalized.fontId
    : getDefaultFontId(theme);

  return { theme, colors: normalized.colors, fontId };
}
