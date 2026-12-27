// @vitest-environment node
import { describe, expect, it } from "vitest";
import { renderToBuffer } from "@react-pdf/renderer";
import * as pdfjs from "pdfjs-dist/legacy/build/pdf.mjs";
import { buildResumeDocumentElement, countPdfPages } from "./generator";

describe("PDF generator helpers", () => {
  it("builds the themed document and counts pages accurately", async () => {
    const longMarkdown = [
      "# Jane Doe",
      "San Francisco, CA · jane@example.com",
      ...Array.from(
        { length: 12 },
        (_, i) =>
          `## Section ${i + 1}\n\n### Role ${i + 1}\n- Bullet one for role ${i + 1}\n- Bullet two for role ${i + 1}\n\nParagraph text for section ${i + 1}.`,
      ),
    ].join("\n\n");

    const element = buildResumeDocumentElement({
      markdown: longMarkdown,
      themeId: "classic",
      colors: {
        paper: "#FFFFFF",
        ink: "#111827",
        muted: "#4B5563",
        accent: "#1F2937",
        rule: "#D1D5DB",
        link: "#1D4ED8",
      },
      fontId: "arimo",
      pageSize: "A4",
    });
    const buffer = await renderToBuffer(
      element as Parameters<typeof renderToBuffer>[0],
    );
    const blob = new Blob([new Uint8Array(buffer)], {
      type: "application/pdf",
    });

    const counted = await countPdfPages(blob);

    expect(counted).toBeGreaterThan(1);

    const loadingTask = pdfjs.getDocument({ data: new Uint8Array(buffer) });
    const doc = await loadingTask.promise;

    expect(counted).toBe(doc.numPages);
    await loadingTask.destroy();
  });

  it("does not count PDF page-like text from metadata as extra pages", async () => {
    const element = buildResumeDocumentElement({
      markdown: "# /Type /Page\n\nHello",
      themeId: "classic",
      colors: {
        paper: "#FFFFFF",
        ink: "#111827",
        muted: "#4B5563",
        accent: "#1F2937",
        rule: "#D1D5DB",
        link: "#1D4ED8",
      },
      fontId: "arimo",
      pageSize: "A4",
    });
    const buffer = await renderToBuffer(
      element as Parameters<typeof renderToBuffer>[0],
    );
    const blob = new Blob([new Uint8Array(buffer)], {
      type: "application/pdf",
    });

    const loadingTask = pdfjs.getDocument({ data: new Uint8Array(buffer) });
    const doc = await loadingTask.promise;

    expect(doc.numPages).toBe(1);
    expect(await countPdfPages(blob)).toBe(1);
    await loadingTask.destroy();
  });
});
