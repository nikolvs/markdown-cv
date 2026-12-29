import { createElement } from "react";
import { pdf } from "@react-pdf/renderer";
import { parseResumeMarkdown } from "@/lib/resume/parse";
import {
  normalizeThemeSettings,
  resolveActiveTheme,
} from "@/lib/state/theme-settings";
import type { PageSize } from "@/lib/state/types";
import type { ThemeColorscheme } from "@/lib/themes/colorschemes";
import { THEME_COMPONENTS } from "@/lib/themes/components";
import { registerBundledFonts } from "./register-fonts";

export interface ResumePdfInput {
  markdown: string;
  themeId: string;
  colors: ThemeColorscheme;
  fontId: string;
  pageSize: PageSize;
}

export interface GeneratedPdf {
  blob: Blob;
  pageCount: number;
}

export function buildResumeDocumentElement(input: ResumePdfInput) {
  registerBundledFonts();
  const model = parseResumeMarkdown(input.markdown);
  const settings = normalizeThemeSettings({
    themeId: input.themeId,
    colors: input.colors,
    fontId: input.fontId,
  });
  const { theme, colors, fontId } = resolveActiveTheme(settings);

  return createElement(THEME_COMPONENTS[theme.id], {
    model,
    tokens: colors,
    font: fontId,
    pageSize: input.pageSize,
  });
}

function stripPdfNonStructuralText(text: string): string {
  let out = "";

  for (let i = 0; i < text.length; i += 1) {
    const char = text[i];

    if (char === "%") {
      while (i < text.length && text[i] !== "\n" && text[i] !== "\r") {
        i += 1;
      }

      out += " ";
      continue;
    }

    if (char === "(") {
      let depth = 1;

      i += 1;

      while (i < text.length && depth > 0) {
        if (text[i] === "\\") {
          i += 1;
        } else if (text[i] === "(") {
          depth += 1;
        } else if (text[i] === ")") {
          depth -= 1;
        }

        i += 1;
      }

      i -= 1;
      out += " ";
      continue;
    }

    if (char === "<") {
      if (text[i + 1] === "<") {
        out += "<<";
        i += 1;
      } else {
        const end = text.indexOf(">", i + 1);

        i = end === -1 ? text.length : end;
        out += " ";
      }

      continue;
    }

    if (
      text.startsWith("stream", i) &&
      (i === 0 || !/[A-Za-z0-9]/.test(text[i - 1])) &&
      (text[i + 6] === "\r" || text[i + 6] === "\n")
    ) {
      const end = text.indexOf("endstream", i + 6);

      i = end === -1 ? text.length : end + "endstream".length - 1;
      out += " ";
      continue;
    }

    out += char;
  }

  return out;
}

export async function countPdfPages(blob: Blob): Promise<number> {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  let text = "";

  try {
    text = new TextDecoder("latin1").decode(bytes);
  } catch {
    for (let i = 0; i < bytes.length; i += 1) {
      text += String.fromCharCode(bytes[i]);
    }
  }

  const matches = stripPdfNonStructuralText(text).match(/\/Type\s*\/Page\b/g);

  return Math.max(1, matches ? matches.length : 1);
}

/** Generates the resume PDF in the browser from the parsed model and settings. */
export async function generateResumePdfBlob(
  input: ResumePdfInput,
): Promise<GeneratedPdf> {
  const documentElement = buildResumeDocumentElement(input);
  const blob = await pdf(documentElement as Parameters<typeof pdf>[0]).toBlob();
  const pageCount = await countPdfPages(blob);

  return { blob, pageCount };
}
