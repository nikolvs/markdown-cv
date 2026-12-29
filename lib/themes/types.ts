import type { FC } from "react";
import type { FontId } from "@/lib/pdf/fonts";
import type { ResumeModel } from "@/lib/resume/types";
import type { PageSize } from "@/lib/state/types";
import type { ThemeColorscheme } from "./colorschemes";

export interface ResumeThemeRenderProps {
  model: ResumeModel;
  tokens: ThemeColorscheme;
  font: FontId;
  pageSize: PageSize;
}

export interface ResumeThemeMetadata {
  id: string;
  name: string;
  description: string;
  /** Per-theme defaults for the six editable colorscheme tokens. */
  defaultColors: ThemeColorscheme;
  defaultFontId: FontId;
}

export interface ResumeTheme extends ResumeThemeMetadata {
  component: FC<ResumeThemeRenderProps>;
}
