import { Font } from "@react-pdf/renderer";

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

let registered = false;

export function isFontId(value: unknown): value is FontId {
  return (
    typeof value === "string" && (ATS_FONT_IDS as string[]).includes(value)
  );
}

export interface RegisterFontOptions {
  /** Prepend a base path or URL to the web font paths (useful for Node rendering). */
  basePath?: string;
}

/** Registers all bundled ATS-safe font families and variants with react-pdf once. */
export function registerBundledFonts(options?: RegisterFontOptions): void {
  if (registered) {
    return;
  }

  const isNode =
    typeof window === "undefined" &&
    typeof process !== "undefined" &&
    typeof process.cwd === "function";
  const basePath =
    options?.basePath ??
    (isNode
      ? `${process.cwd()}/public`
      : (process.env.NEXT_PUBLIC_BASE_PATH ?? ""));

  for (const definition of Object.values(ATS_FONT_FAMILIES)) {
    const resolve = (src: string) => `${basePath}${src}`;

    Font.register({
      family: definition.familyName,
      fonts: [
        {
          src: resolve(definition.files.regular),
          fontWeight: 400,
          fontStyle: "normal",
        },
        {
          src: resolve(definition.files.bold),
          fontWeight: 700,
          fontStyle: "normal",
        },
        {
          src: resolve(definition.files.italic),
          fontWeight: 400,
          fontStyle: "italic",
        },
      ],
    });
  }

  registered = true;
}

export function resetFontRegistrationForTests(): void {
  registered = false;
}

export function getFontFamilyName(fontId: FontId): string {
  return ATS_FONT_FAMILIES[fontId].familyName;
}
