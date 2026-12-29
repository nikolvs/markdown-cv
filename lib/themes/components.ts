import type { FC } from "react";
import { classicTheme } from "./classic";
import { compactTheme } from "./compact";
import { modernTheme } from "./modern";
import type { ResumeThemeRenderProps } from "./types";

/** PDF renderers, kept apart from the metadata registry so the UI never pulls in react-pdf. */
export const THEME_COMPONENTS: Record<
  string,
  FC<ResumeThemeRenderProps>
> = Object.fromEntries(
  [classicTheme, modernTheme, compactTheme].map((theme) => [
    theme.id,
    theme.component,
  ]),
);
