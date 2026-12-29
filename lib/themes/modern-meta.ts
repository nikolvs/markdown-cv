import type { ThemeColorscheme } from "./colorschemes";
import type { ResumeThemeMetadata } from "./types";

export const modernThemeMeta: ResumeThemeMetadata = {
  id: "modern",
  name: "Modern",
  description: "Clean sans typography with accent section headings.",
  defaultColors: {
    paper: "#FFFFFF",
    ink: "#0B1220",
    muted: "#4B5563",
    accent: "#1D4ED8",
    rule: "#BFDBFE",
    link: "#1D4ED8",
  } satisfies ThemeColorscheme,
  defaultFontId: "carlito",
};
