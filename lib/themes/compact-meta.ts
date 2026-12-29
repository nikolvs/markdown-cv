import type { ThemeColorscheme } from "./colorschemes";
import type { ResumeThemeMetadata } from "./types";

export const compactThemeMeta: ResumeThemeMetadata = {
  id: "compact",
  name: "Compact",
  description: "Tighter spacing and smaller type for dense resumes.",
  defaultColors: {
    paper: "#FFFFFF",
    ink: "#18181B",
    muted: "#52525B",
    accent: "#18181B",
    rule: "#D4D4D8",
    link: "#1D4ED8",
  } satisfies ThemeColorscheme,
  defaultFontId: "arimo",
};
