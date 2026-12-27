import { isFontId, type FontId } from "@/lib/pdf/fonts";
import { classicTheme } from "./classic";
import { compactTheme } from "./compact";
import { modernTheme } from "./modern";
import type { ThemeColorscheme } from "./colorschemes";
import type { ResumeTheme } from "./types";

export const THEMES: ResumeTheme[] = [classicTheme, modernTheme, compactTheme];

export function getThemeById(themeId: string): ResumeTheme | undefined {
  return THEMES.find((theme) => theme.id === themeId);
}

export function isThemeId(value: unknown): value is string {
  return (
    typeof value === "string" && THEMES.some((theme) => theme.id === value)
  );
}

export function getDefaultColors(theme: ResumeTheme): ThemeColorscheme {
  return { ...theme.defaultColors };
}

export function isFontInTheme(
  theme: ResumeTheme,
  fontId: unknown,
): fontId is FontId {
  return isFontId(fontId) && theme.fonts.includes(fontId);
}

export function getDefaultFontId(theme: ResumeTheme): FontId {
  if (!isFontInTheme(theme, theme.defaultFontId)) {
    throw new Error(`Theme ${theme.id} has an invalid default font`);
  }

  return theme.defaultFontId;
}
