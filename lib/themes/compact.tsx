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
  ink: "#18181B",
  muted: "#52525B",
  accent: "#18181B",
  rule: "#D4D4D8",
  link: "#1D4ED8",
};

function createStyles(
  font: FontId,
  tokens: ThemeColorscheme,
): ResumePrimitiveStyles {
  const fontFamily = getFontFamilyName(font);
  const base = { fontFamily, fontSize: 9.5, color: tokens.ink };

  return StyleSheet.create({
    container: {},
    name: { ...base, fontSize: 20, fontWeight: 700, marginBottom: 3 },
    headline: {
      ...base,
      fontSize: 11.5,
      fontWeight: 700,
      color: tokens.accent,
      marginBottom: 5,
    },
    section: { marginTop: 10 },
    sectionTitle: {
      ...base,
      fontSize: 10.5,
      fontWeight: 700,
      color: tokens.accent,
      letterSpacing: 0.5,
      paddingBottom: 2,
      borderBottomWidth: 0.75,
      borderBottomColor: tokens.rule,
      marginBottom: 4,
    },
    subsection: { marginTop: 5 },
    subsectionTitle: {
      ...base,
      fontSize: 9.75,
      fontWeight: 700,
      marginBottom: 1,
    },
    paragraph: { ...base, lineHeight: 1.3, marginBottom: 3 },
    list: { marginBottom: 2 },
    listItem: { flexDirection: "row", marginBottom: 1 },
    bullet: { ...base, width: 10 },
    listItemText: { ...base, flex: 1, lineHeight: 1.3 },
    strong: { fontFamily, fontWeight: 700 },
    emphasis: { fontFamily, fontStyle: "italic" },
    code: { fontFamily, color: tokens.muted },
    link: { fontFamily, color: tokens.link, textDecoration: "underline" },
  });
}

function CompactTheme({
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
      pageStyle={{ paddingTop: 32, paddingBottom: 32, paddingHorizontal: 34 }}
    >
      <ResumeDocumentBody model={model} styles={styles} />
    </ResumePageShell>
  );
}

export const compactTheme: ResumeTheme = {
  id: "compact",
  name: "Compact",
  description: "Tighter spacing and smaller type for dense resumes.",
  defaultColors,
  fonts: ["arimo", "carlito", "tinos", "gelasio"],
  defaultFontId: "arimo",
  component: CompactTheme,
};
