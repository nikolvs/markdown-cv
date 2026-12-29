import { Font } from "@react-pdf/renderer";
import { ATS_FONT_FAMILIES } from "./fonts";

interface RegisterFontOptions {
  /** Prepend a base path or URL to the web font paths (useful for Node rendering). */
  basePath?: string;
}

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
