import { Font } from "@react-pdf/renderer";
import {
  ATS_FONT_FAMILIES,
  FONT_VARIANTS,
  getFontFileUrls,
  type FontVariantSources,
} from "./fonts";

interface RegisterFontOptions {
  /** Prepend a base path or URL to the web font paths (useful for Node rendering). */
  basePath?: string;
}

const VARIANT_STYLES: Record<
  keyof FontVariantSources,
  { fontWeight: number; fontStyle: "normal" | "italic" }
> = {
  regular: { fontWeight: 400, fontStyle: "normal" },
  bold: { fontWeight: 700, fontStyle: "normal" },
  italic: { fontWeight: 400, fontStyle: "italic" },
};

let registered = false;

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
    const urls = getFontFileUrls(definition.id, basePath);

    Font.register({
      family: definition.familyName,
      fonts: FONT_VARIANTS.map((variant, index) => ({
        src: urls[index],
        ...VARIANT_STYLES[variant],
      })),
    });
  }

  registered = true;
}

export function resetFontRegistrationForTests(): void {
  registered = false;
}
