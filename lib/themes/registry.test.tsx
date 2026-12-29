// @vitest-environment node
import fs from "node:fs";
import path from "node:path";
import { createElement } from "react";
import { beforeAll, describe, expect, it } from "vitest";
import { renderToBuffer } from "@react-pdf/renderer";
import * as pdfjs from "pdfjs-dist/legacy/build/pdf.mjs";
import { ATS_FONT_IDS } from "@/lib/pdf/fonts";
import { registerBundledFonts } from "@/lib/pdf/register-fonts";
import { EXAMPLE_RESUME } from "@/lib/resume/example";
import { parseResumeMarkdown } from "@/lib/resume/parse";
import { THEMES, getDefaultColors, getDefaultFontId } from "./registry";
import { THEME_COMPONENTS } from "./components";
import { validateColorscheme, type ThemeColorscheme } from "./colorschemes";

const model = parseResumeMarkdown(EXAMPLE_RESUME);

const CUSTOM_COLORS: ThemeColorscheme = {
  paper: "#FFFFFF",
  ink: "#0F172A",
  muted: "#334155",
  accent: "#6D28D9",
  rule: "#CBD5E1",
  link: "#2563EB",
};

beforeAll(() => {
  registerBundledFonts();
});

describe("theme registry", () => {
  it("ships three single-column starter themes with default color tokens and fonts", () => {
    expect(THEMES.map((t) => t.id)).toEqual(["classic", "modern", "compact"]);
    expect(THEMES.map((t) => t.name)).toEqual(["Classic", "Modern", "Compact"]);
    expect(validateColorscheme(CUSTOM_COLORS)).toEqual([]);

    for (const theme of THEMES) {
      expect(theme).not.toHaveProperty("colorschemes");
      expect(theme).not.toHaveProperty("defaultColorschemeId");
      expect(validateColorscheme(getDefaultColors(theme))).toEqual([]);
      expect(ATS_FONT_IDS).toContain(getDefaultFontId(theme));
    }
  });

  it("renders every theme × color set × font × page size without error", async () => {
    const pageSizes = ["A4", "Letter"] as const;

    for (const theme of THEMES) {
      for (const colors of [getDefaultColors(theme), CUSTOM_COLORS]) {
        for (const fontId of ATS_FONT_IDS) {
          for (const pageSize of pageSizes) {
            const element = createElement(THEME_COMPONENTS[theme.id], {
              model,
              tokens: colors,
              font: fontId,
              pageSize,
            });
            const buffer = await renderToBuffer(
              element as Parameters<typeof renderToBuffer>[0],
            );

            expect(buffer.subarray(0, 5).toString()).toBe("%PDF-");
            expect(buffer.length).toBeGreaterThan(1000);
          }
        }
      }
    }
  });

  it("maps A4 and Letter to the correct PDF page dimensions", async () => {
    const theme = THEMES[0];
    const colors = getDefaultColors(theme);
    const sizes: Array<["A4" | "Letter", number, number]> = [
      ["A4", 595.28, 841.89],
      ["Letter", 612, 792],
    ];

    for (const [pageSize, expectedWidth, expectedHeight] of sizes) {
      const element = createElement(THEME_COMPONENTS[theme.id], {
        model,
        tokens: colors,
        font: theme.defaultFontId,
        pageSize,
      });
      const buffer = await renderToBuffer(
        element as Parameters<typeof renderToBuffer>[0],
      );
      const loadingTask = pdfjs.getDocument({
        data: new Uint8Array(buffer),
      });
      const doc = await loadingTask.promise;
      const page = await doc.getPage(1);
      const viewport = page.getViewport({ scale: 1 });

      expect(viewport.width).toBeCloseTo(expectedWidth, 1);
      expect(viewport.height).toBeCloseTo(expectedHeight, 1);
      await loadingTask.destroy();
    }
  });

  it("UI-facing theme metadata stays free of react-pdf", () => {
    const themesDir = path.join(process.cwd(), "lib", "themes");
    const files = fs
      .readdirSync(themesDir)
      .filter(
        (name) =>
          name === "registry.ts" ||
          name === "components.ts" ||
          name.endsWith("-meta.ts"),
      );

    expect(files.length).toBeGreaterThan(0);

    for (const file of files) {
      const source = fs.readFileSync(path.join(themesDir, file), "utf8");

      expect(source, `${file} imports react-pdf`).not.toMatch(
        /@react-pdf\/renderer/,
      );
    }
  });

  it("themes import no images, icons, raw HTML, or markdown parsers", () => {
    const themesDir = path.join(process.cwd(), "lib", "themes");
    const files = fs
      .readdirSync(themesDir)
      .filter((name) => /\.(ts|tsx)$/.test(name) && !/\.test\./.test(name));

    const forbidden = [
      /from\s+["']lucide-react["']/,
      /from\s+["']react-icons/,
      /from\s+["']react-markdown["']/,
      /from\s+["']rehype-raw["']/,
      /from\s+["']remark/,
      /dangerouslySetInnerHTML/,
      /innerHTML/,
      /<(img|svg|script|iframe|div|span|table|a|p|h[1-6])\b/,
    ];

    for (const file of files) {
      const source = fs.readFileSync(path.join(themesDir, file), "utf8");

      for (const pattern of forbidden) {
        expect(source, `${file} matched forbidden ${pattern}`).not.toMatch(
          pattern,
        );
      }

      // Only StyleSheet may be imported from @react-pdf/renderer.
      const reactPdfImport = source.match(
        /import\s*\{([^}]*)\}\s*from\s*["']@react-pdf\/renderer["']/,
      );

      if (reactPdfImport) {
        const names = reactPdfImport[1]
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean);

        expect(
          names,
          `${file} imports disallowed react-pdf components`,
        ).toEqual(["StyleSheet"]);
      }

      if (
        file !== "registry.ts" &&
        file !== "types.ts" &&
        file !== "colorschemes.ts" &&
        file !== "components.ts" &&
        !file.endsWith("-meta.ts")
      ) {
        expect(source).toContain("ResumeDocumentBody");
        expect(source).toContain("ResumePageShell");
      }
    }
  });
});
