// @vitest-environment node
import { beforeAll, describe, expect, it } from "vitest";
import {
  Document,
  Page,
  StyleSheet,
  renderToBuffer,
} from "@react-pdf/renderer";
import * as pdfjs from "pdfjs-dist/legacy/build/pdf.mjs";
import { parseResumeMarkdown } from "@/lib/resume/parse";
import { registerBundledFonts } from "./register-fonts";
import { ResumeDocumentBody, type ResumePrimitiveStyles } from "./primitives";

const base = { fontFamily: "Arimo", fontSize: 10, color: "#000000" };

const styles: ResumePrimitiveStyles = StyleSheet.create({
  container: { padding: 40 },
  name: { ...base, fontSize: 20, fontWeight: 700, marginBottom: 6 },
  headline: { ...base, fontSize: 12, fontWeight: 700, marginBottom: 6 },
  section: { marginTop: 10 },
  sectionTitle: { ...base, fontSize: 12, fontWeight: 700, marginBottom: 4 },
  subsection: { marginTop: 4 },
  subsectionTitle: {
    ...base,
    fontSize: 10.5,
    fontWeight: 700,
    marginBottom: 2,
  },
  paragraph: { ...base, marginBottom: 4 },
  list: { marginBottom: 4 },
  listItem: { flexDirection: "row", marginBottom: 2 },
  bullet: { ...base, width: 10 },
  listItemText: { ...base, flex: 1 },
  strong: { fontFamily: "Arimo", fontWeight: 700 },
  emphasis: { fontFamily: "Arimo", fontStyle: "italic" },
  code: { fontFamily: "Arimo" },
  link: { color: "#2563EB", textDecoration: "underline" },
});

async function renderAndExtract(markdown: string) {
  const model = parseResumeMarkdown(markdown);
  const buffer = await renderToBuffer(
    <Document>
      <Page size="A4">
        <ResumeDocumentBody model={model} styles={styles} />
      </Page>
    </Document>,
  );
  const loadingTask = pdfjs.getDocument({
    data: new Uint8Array(buffer),
    useSystemFonts: true,
  });
  const doc = await loadingTask.promise;
  const page = await doc.getPage(1);
  const content = await page.getTextContent();
  const items = content.items
    .map((item) =>
      "str" in item ? { str: item.str, height: item.height } : null,
    )
    .filter((item): item is { str: string; height: number } => item !== null);
  const text = items.map((item) => item.str).join(" ");
  const annotations = await page.getAnnotations();
  const links = annotations
    .filter((a) => a.subtype === "Link")
    .map((a) => a.unsafeUrl || a.url)
    .filter((url): url is string => typeof url === "string");

  await loadingTask.destroy();

  return {
    buffer,
    text,
    links,
    items,
    itemStrings: items.map((item) => item.str),
  };
}

beforeAll(() => {
  registerBundledFonts();
});

describe("shared resume primitives", () => {
  it("renders content in Markdown source order with literal bullets", async () => {
    const md = `# Jane Doe

San Francisco, CA

## Experience

### Senior Designer — Acme
- Led design systems
- Shipped onboarding

## Skills

Design systems, Research
`;
    const { text } = await renderAndExtract(md);
    const normalized = text.replace(/\s+/g, " ");

    const order = [
      "Jane Doe",
      "San Francisco, CA",
      "Experience",
      "Senior Designer — Acme",
      "Led design systems",
      "Shipped onboarding",
      "Skills",
      "Design systems, Research",
    ];
    let lastIndex = -1;

    for (const needle of order) {
      const idx = normalized.indexOf(needle);

      expect(
        idx,
        `expected to find "${needle}" in extracted text: ${normalized}`,
      ).toBeGreaterThan(-1);

      expect(idx, `expected "${needle}" after previous block`).toBeGreaterThan(
        lastIndex,
      );

      lastIndex = idx;
    }

    // Literal bullet characters precede each list item.
    expect(normalized).toMatch(/•\s*Led design systems/);
    expect(normalized).toMatch(/•\s*Shipped onboarding/);
  });

  it("keeps http, https, mailto, and tel links as real PDF link annotations with targets", async () => {
    const md = `# Jane Doe
[jane@example.com](mailto:jane@example.com) · [(555) 123-4567](tel:+15551234567) · [Site](https://example.com) · [Old](http://example.com/old)
`;
    const { text, links } = await renderAndExtract(md);

    expect(links).toEqual(
      expect.arrayContaining([
        "mailto:jane@example.com",
        "tel:+15551234567",
        "https://example.com",
        "http://example.com/old",
      ]),
    );

    expect(text).toContain("jane@example.com");
    expect(text).toContain("(555) 123-4567");
    expect(text).toContain("Site");
    expect(text).toContain("Old");
  });

  it("renders inline strong/emphasis/code and ordered list markers as real text", async () => {
    const md = `# Jane
**Bold** and *italic* and \`code\`

1. First step
2. Second step
`;
    const { text } = await renderAndExtract(md);
    const normalized = text.replace(/\s+/g, " ");

    expect(normalized).toContain("Bold");
    expect(normalized).toContain("italic");
    expect(normalized).toContain("code");
    expect(normalized).toMatch(/1\.\s*First step/);
    expect(normalized).toMatch(/2\.\s*Second step/);
  });

  it("only treats the first bold paragraph directly under the name as the headline", async () => {
    const md = `# Jane Doe

**Software Engineer**

## Experience

**References available on request**
`;
    const { items } = await renderAndExtract(md);
    const headline = items.find((item) =>
      item.str.includes("Software Engineer"),
    );
    const boldParagraph = items.find((item) =>
      item.str.includes("References available on request"),
    );

    expect(headline).toBeDefined();
    expect(boldParagraph).toBeDefined();
    expect(headline!.height).toBeGreaterThan(boldParagraph!.height);
  });

  it("does not render images", async () => {
    const md = `# Jane
Before ![photo](photo.png) After
`;
    const { text, buffer } = await renderAndExtract(md);

    expect(text.replace(/\s+/g, " ")).toContain("Before");
    expect(text.replace(/\s+/g, " ")).toContain("After");
    // No raster image XObjects should be present in the generated PDF.
    expect(buffer.toString("latin1")).not.toMatch(/\/Subtype\s*\/Image/);
  });
});
