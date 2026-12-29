import { getBasePath } from "@/lib/pwa/base-path";

export type FontId = "arimo" | "carlito" | "tinos" | "gelasio";

export interface FontVariantSources {
  regular: string;
  bold: string;
  italic: string;
}

export interface FontFamilyDefinition {
  id: FontId;
  /** CSS / react-pdf registered family name. */
  familyName: string;
  /** Friendly label shown in the picker. */
  label: string;
  files: FontVariantSources;
}

export const ATS_FONT_IDS: FontId[] = ["arimo", "carlito", "tinos", "gelasio"];

export const FONT_VARIANTS = ["regular", "bold", "italic"] as const;

export const ATS_FONT_FAMILIES: Record<FontId, FontFamilyDefinition> = {
  arimo: {
    id: "arimo",
    familyName: "Arimo",
    label: "Arimo",
    files: {
      regular: "/fonts/Arimo-Regular.ttf",
      bold: "/fonts/Arimo-Bold.ttf",
      italic: "/fonts/Arimo-Italic.ttf",
    },
  },
  carlito: {
    id: "carlito",
    familyName: "Carlito",
    label: "Carlito",
    files: {
      regular: "/fonts/Carlito-Regular.ttf",
      bold: "/fonts/Carlito-Bold.ttf",
      italic: "/fonts/Carlito-Italic.ttf",
    },
  },
  tinos: {
    id: "tinos",
    familyName: "Tinos",
    label: "Tinos",
    files: {
      regular: "/fonts/Tinos-Regular.ttf",
      bold: "/fonts/Tinos-Bold.ttf",
      italic: "/fonts/Tinos-Italic.ttf",
    },
  },
  gelasio: {
    id: "gelasio",
    familyName: "Gelasio",
    label: "Gelasio",
    files: {
      regular: "/fonts/Gelasio-Regular.ttf",
      bold: "/fonts/Gelasio-Bold.ttf",
      italic: "/fonts/Gelasio-Italic.ttf",
    },
  },
};

export function isFontId(value: unknown): value is FontId {
  return (
    typeof value === "string" && (ATS_FONT_IDS as string[]).includes(value)
  );
}

export function getFontFamilyName(fontId: FontId): string {
  return ATS_FONT_FAMILIES[fontId].familyName;
}

/** Resolves every file for a font family in `FONT_VARIANTS` order. */
export function getFontFileUrls(
  fontId: FontId,
  basePath = getBasePath(),
): string[] {
  const { files } = ATS_FONT_FAMILIES[fontId];

  return FONT_VARIANTS.map((variant) => `${basePath}${files[variant]}`);
}
