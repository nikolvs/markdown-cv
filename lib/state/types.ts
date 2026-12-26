import type { ThemeColorscheme } from "@/lib/themes/colorschemes";

export type PageSize = "A4" | "Letter";
export type AppAppearance = "light" | "dark";

export interface ExportSettings {
  pageSize: PageSize;
}

export interface AppSettings {
  appAppearance: AppAppearance;
}

export interface ThemeSettings {
  themeId: string;
  /** The active editable colorscheme (all six tokens). */
  colors: ThemeColorscheme;
  fontId: string;
}
