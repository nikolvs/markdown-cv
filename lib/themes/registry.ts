import { isFontId, type FontId } from "@/lib/pdf/fonts";
import { classicThemeMeta } from "./classic-meta";
import { compactThemeMeta } from "./compact-meta";
import { modernThemeMeta } from "./modern-meta";
import type { ThemeColorscheme } from "./colorschemes";
import type { ResumeThemeMetadata } from "./types";

export const THEMES: ResumeThemeMetadata[] = [
  classicThemeMeta,
  modernThemeMeta,
  compactThemeMeta,
];

export function getThemeById(themeId: string): ResumeThemeMetadata | undefined {
  return THEMES.find((theme) => theme.id === themeId);
}

export function isThemeId(value: unknown): value is string {
  return (
    typeof value === "string" && THEMES.some((theme) => theme.id === value)
  );
}

export function getDefaultColors(theme: ResumeThemeMetadata): ThemeColorscheme {
  return { ...theme.defaultColors };
}

export function getDefaultFontId(theme: ResumeThemeMetadata): FontId {
  if (!isFontId(theme.defaultFontId)) {
    throw new Error(`Theme ${theme.id} has an invalid default font`);
  }

  return theme.defaultFontId;
}
