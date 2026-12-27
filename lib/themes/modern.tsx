import { StyleSheet } from "@react-pdf/renderer";
import { getFontFamilyName, type FontId } from "@/lib/pdf/fonts";
import {
  ResumeDocumentBody,
  type ResumePrimitiveStyles,
} from "@/lib/pdf/primitives";
import { ResumePageShell } from "@/lib/pdf/page-shell";
import type { ThemeColorscheme } from "./colorschemes";
import type { ResumeTheme, ResumeThemeRenderProps } from "./types";

const defaultColors: ThemeColorscheme = {
  paper: "#FFFFFF",
  ink: "#0B1220",
  muted: "#4B5563",
  accent: "#1D4ED8",
  rule: "#BFDBFE",
  link: "#1D4ED8",
};

function createStyles(
  font: FontId,
  tokens: ThemeColorscheme,
): ResumePrimitiveStyles {
  const fontFamily = getFontFamilyName(font);
  const base = { fontFamily, fontSize: 10, color: tokens.ink };

  return StyleSheet.create({
    container: {},
    name: { ...base, fontSize: 26, fontWeight: 700, marginBottom: 4 },
    headline: {
      ...base,
      fontSize: 14,
      fontWeight: 700,
      color: tokens.accent,
      marginBottom: 8,
    },
    section: { marginTop: 16 },
    sectionTitle: {
      ...base,
      fontSize: 12,
      fontWeight: 700,
      color: tokens.accent,
      letterSpacing: 0.6,
      marginBottom: 6,
    },
    subsection: { marginTop: 8 },
    subsectionTitle: {
      ...base,
      fontSize: 10.5,
      fontWeight: 700,
      marginBottom: 2,
    },
    paragraph: { ...base, lineHeight: 1.45, marginBottom: 5 },
    list: { marginBottom: 4 },
    listItem: { flexDirection: "row", marginBottom: 2 },
    bullet: { ...base, width: 12, color: tokens.accent },
    listItemText: { ...base, flex: 1, lineHeight: 1.45 },
    strong: { fontFamily, fontWeight: 700 },
    emphasis: { fontFamily, fontStyle: "italic" },
    code: { fontFamily, color: tokens.muted },
    link: { fontFamily, color: tokens.link, textDecoration: "underline" },
  });
}

function ModernTheme({
  model,
  tokens,
  font,
  pageSize,
}: ResumeThemeRenderProps) {
  const styles = createStyles(font, tokens);

  return (
    <ResumePageShell
      model={model}
      pageSize={pageSize}
      paper={tokens.paper}
      pageStyle={{ paddingTop: 44, paddingBottom: 44, paddingHorizontal: 46 }}
    >
      <ResumeDocumentBody model={model} styles={styles} />
    </ResumePageShell>
  );
}

export const modernTheme: ResumeTheme = {
  id: "modern",
  name: "Modern",
  description: "Clean sans typography with accent section headings.",
  defaultColors,
  fonts: ["arimo", "carlito", "tinos", "gelasio"],
  defaultFontId: "carlito",
  component: ModernTheme,
};
