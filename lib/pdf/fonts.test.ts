import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { Font } from "@react-pdf/renderer";
import {
  ATS_FONT_FAMILIES,
  ATS_FONT_IDS,
  FONT_VARIANTS,
  isFontId,
} from "./fonts";
import {
  registerBundledFonts,
  resetFontRegistrationForTests,
} from "./register-fonts";

describe("ATS-safe font registry", () => {
  it("defines Arimo, Carlito, Tinos, and Gelasio with regular/bold/italic variants", () => {
    expect(ATS_FONT_IDS).toEqual(["arimo", "carlito", "tinos", "gelasio"]);

    expect(
      new Set(ATS_FONT_IDS.map((id) => ATS_FONT_FAMILIES[id].familyName)),
    ).toEqual(new Set(["Arimo", "Carlito", "Tinos", "Gelasio"]));

    for (const id of ATS_FONT_IDS) {
      const family = ATS_FONT_FAMILIES[id];

      for (const variant of FONT_VARIANTS) {
        const src = family.files[variant];

        expect(src).toMatch(/^\/fonts\/.+\.ttf$/);
        const diskPath = path.join(
          process.cwd(),
          "public",
          src.replace(/^\//, ""),
        );

        expect(fs.existsSync(diskPath), `missing font file ${diskPath}`).toBe(
          true,
        );

        expect(fs.statSync(diskPath).size).toBeGreaterThan(10_000);
      }
    }
  });

  it("prefixes browser font paths with NEXT_PUBLIC_BASE_PATH", () => {
    const previous = process.env.NEXT_PUBLIC_BASE_PATH;

    process.env.NEXT_PUBLIC_BASE_PATH = "/markdown-cv";

    try {
      resetFontRegistrationForTests();
      registerBundledFonts();
      const fonts = Font.getRegisteredFonts();

      for (const id of ATS_FONT_IDS) {
        const family = ATS_FONT_FAMILIES[id];
        const sources = fonts[family.familyName].sources.map(
          (source) => source.src,
        );

        expect(sources).toEqual(
          FONT_VARIANTS.map(
            (variant) => `/markdown-cv${family.files[variant]}`,
          ),
        );
      }
    } finally {
      if (previous === undefined) {
        delete process.env.NEXT_PUBLIC_BASE_PATH;
      } else {
        process.env.NEXT_PUBLIC_BASE_PATH = previous;
      }

      Font.clear();
      resetFontRegistrationForTests();
    }
  });

  it("registers all families and variants without throwing", () => {
    resetFontRegistrationForTests();
    expect(() => registerBundledFonts()).not.toThrow();
    // Idempotent second call must also be safe.
    expect(() => registerBundledFonts()).not.toThrow();

    const registered = Font.getRegisteredFontFamilies();

    expect(registered).toEqual(
      expect.arrayContaining(["Arimo", "Carlito", "Tinos", "Gelasio"]),
    );
  });

  it("validates font ids", () => {
    expect(isFontId("arimo")).toBe(true);
    expect(isFontId("comic-sans")).toBe(false);
    expect(isFontId(42)).toBe(false);
  });
});
