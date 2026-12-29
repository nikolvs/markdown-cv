import type { ThemeColorscheme } from "./colorschemes";
import type { ResumeThemeMetadata } from "./types";

export const classicThemeMeta: ResumeThemeMetadata = {
  id: "classic",
  name: "Classic",
  description: "Serif and sans options with subtle rules and generous spacing.",
  defaultColors: {
    paper: "#FFFFFF",
    ink: "#111827",
    muted: "#4B5563",
    accent: "#1F2937",
    rule: "#D1D5DB",
    link: "#1D4ED8",
  } satisfies ThemeColorscheme,
  defaultFontId: "arimo",
};
