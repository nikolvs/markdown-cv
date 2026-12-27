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
  ink: "#111827",
  muted: "#4B5563",
  accent: "#1F2937",
  rule: "#D1D5DB",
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
    name: {
      ...base,
      fontSize: 24,
      fontWeight: 700,
      marginBottom: 6,
      paddingBottom: 6,
      borderBottomWidth: 1,
      borderBottomColor: tokens.rule,
    },
    headline: {
      ...base,
      fontSize: 13,
      fontWeight: 700,
      color: tokens.accent,
      letterSpacing: 0.4,
      marginBottom: 8,
    },
    section: { marginTop: 14 },
    sectionTitle: {
      ...base,
      fontSize: 11,
      fontWeight: 700,
      color: tokens.accent,
      letterSpacing: 1.1,
      paddingBottom: 3,
      borderBottomWidth: 0.75,
      borderBottomColor: tokens.rule,
      marginBottom: 6,
    },
    subsection: { marginTop: 8 },
    subsectionTitle: {
      ...base,
      fontSize: 10.5,
      fontWeight: 700,
      marginBottom: 2,
    },
    paragraph: { ...base, lineHeight: 1.4, marginBottom: 5 },
    list: { marginBottom: 4 },
    listItem: { flexDirection: "row", marginBottom: 2 },
    bullet: { ...base, width: 12 },
    listItemText: { ...base, flex: 1, lineHeight: 1.4 },
    strong: { fontFamily, fontWeight: 700 },
    emphasis: { fontFamily, fontStyle: "italic" },
    code: { fontFamily, color: tokens.muted },
    link: { fontFamily, color: tokens.link, textDecoration: "underline" },
  });
}

function ClassicTheme({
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
      pageStyle={{ paddingTop: 42, paddingBottom: 42, paddingHorizontal: 44 }}
    >
      <ResumeDocumentBody model={model} styles={styles} />
    </ResumePageShell>
  );
}

export const classicTheme: ResumeTheme = {
  id: "classic",
  name: "Classic",
  description: "Serif and sans options with subtle rules and generous spacing.",
  defaultColors,
  fonts: ["arimo", "carlito", "tinos", "gelasio"],
  defaultFontId: "arimo",
  component: ClassicTheme,
};
