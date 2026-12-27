import { describe, expect, it } from "vitest";
import { inlineToPlainText, parseResumeMarkdown } from "./parse";
import type { ResumeBlock } from "./types";

const typesOf = (blocks: ResumeBlock[]) => blocks.map((b) => b.type);

describe("parseResumeMarkdown", () => {
  it("preserves source order and maps #/##/### headings", () => {
    const md = `# Jane Doe

San Francisco, CA

## Experience

### Senior Designer — Acme
- Led design systems
- Shipped onboarding

## Skills

Design systems, Research
`;
    const model = parseResumeMarkdown(md);

    expect(model.title).toBe("Jane Doe");

    expect(typesOf(model.blocks)).toEqual([
      "name",
      "paragraph",
      "section",
      "section",
    ]);

    const experience = model.blocks[2];

    expect(experience.type).toBe("section");

    if (experience.type !== "section") {
      throw new Error("expected section");
    }

    expect(inlineToPlainText(experience.title)).toBe("Experience");
    expect(typesOf(experience.children)).toEqual(["section"]);

    const role = experience.children[0];

    expect(role.type).toBe("section");

    if (role.type !== "section") {
      throw new Error("expected subsection");
    }

    expect(inlineToPlainText(role.title)).toBe("Senior Designer — Acme");

    const list = role.children[0];

    expect(list.type).toBe("list");

    if (list.type !== "list") {
      throw new Error("expected list");
    }

    expect(list.ordered).toBe(false);

    expect(list.items.map(inlineToPlainText)).toEqual([
      "Led design systems",
      "Shipped onboarding",
    ]);

    const skills = model.blocks[3];

    if (skills.type !== "section") {
      throw new Error("expected section");
    }

    expect(inlineToPlainText(skills.title)).toBe("Skills");

    expect(
      inlineToPlainText(
        skills.children[0].type === "paragraph"
          ? skills.children[0].content
          : [],
      ),
    ).toBe("Design systems, Research");
  });

  it("preserves inline strong, emphasis, code, and allowed links with original targets", () => {
    const md = `# Jane

**Bold** and *italic* and \`code\` with [site](https://example.com/a?b=1), [plain](http://example.com), [mail](mailto:jane@example.com), and [phone](tel:+15551234567). Bad [js](javascript:alert(1)).
`;
    const model = parseResumeMarkdown(md);
    const paragraph = model.blocks[1];

    expect(paragraph.type).toBe("paragraph");

    if (paragraph.type !== "paragraph") {
      throw new Error("expected paragraph");
    }

    const inlineTypes = paragraph.content.map((n) => n.type);

    expect(inlineTypes).toContain("strong");
    expect(inlineTypes).toContain("emphasis");
    expect(inlineTypes).toContain("code");

    const links = paragraph.content.filter((n) => n.type === "link");

    expect(links.map((l) => (l.type === "link" ? l.url : ""))).toEqual([
      "https://example.com/a?b=1",
      "http://example.com",
      "mailto:jane@example.com",
      "tel:+15551234567",
    ]);

    expect(inlineToPlainText(paragraph.content)).toContain("js");
    expect(links).toHaveLength(4);
  });

  it("supports ordered lists", () => {
    const model = parseResumeMarkdown("# A\n\n1. First\n2. Second\n");
    const list = model.blocks[1];

    expect(list.type).toBe("list");

    if (list.type !== "list") {
      throw new Error("expected list");
    }

    expect(list.ordered).toBe(true);
    expect(list.items.map(inlineToPlainText)).toEqual(["First", "Second"]);
  });

  it("separates multiple paragraphs inside one list item", () => {
    const model = parseResumeMarkdown(
      "# A\n\n- first paragraph\n\n  second paragraph\n",
    );
    const list = model.blocks[1];

    expect(list.type).toBe("list");

    if (list.type !== "list") {
      throw new Error("expected list");
    }

    expect(list.items.map(inlineToPlainText)).toEqual([
      "first paragraph second paragraph",
    ]);
  });

  it("drops raw HTML and images", () => {
    const md = `# Jane

<script>alert("x")</script>

<img src="x.png" onerror="alert(1)" />

Hello <b>world</b> ![alt text](photo.png)
`;
    const model = parseResumeMarkdown(md);
    const plain = JSON.stringify(model);

    expect(plain).not.toContain("<script");
    expect(plain).not.toContain("<img");
    expect(plain).not.toContain("<b>");
    expect(plain).not.toContain("photo.png");
    expect(model.blocks.some((b) => b.type === "paragraph")).toBe(true);
    const paragraphTexts = model.blocks
      .filter(
        (b): b is Extract<ResumeBlock, { type: "paragraph" }> =>
          b.type === "paragraph",
      )
      .map((b) => inlineToPlainText(b.content))
      .join(" ");

    expect(paragraphTexts).toContain("world");
  });

  it("treats frontmatter-like text as ordinary Markdown content", () => {
    const md = `---
title: Not Metadata
author: Someone
---
# Real Name

Summary paragraph.
`;
    const model = parseResumeMarkdown(md);

    expect(model.title).toBe("Real Name");
    const plain = model.blocks
      .map((b) => {
        if (b.type === "paragraph") {
          return inlineToPlainText(b.content);
        }

        if (b.type === "name") {
          return inlineToPlainText(b.text);
        }

        if (b.type === "section") {
          return inlineToPlainText(b.title);
        }

        return b.items.map(inlineToPlainText).join(" ");
      })
      .join("\n");

    expect(plain).toContain("title: Not Metadata");
    expect(plain).toContain("author: Someone");
    expect(plain).toContain("Summary paragraph.");
  });

  it("handles empty and whitespace-only input", () => {
    expect(parseResumeMarkdown("")).toEqual({ title: "", blocks: [] });

    expect(parseResumeMarkdown("   \n\t\n  ")).toEqual({
      title: "",
      blocks: [],
    });
  });

  it("does not throw on malformed Markdown", () => {
    const md = `**unclosed emphasis

- item one
  - nested malformed
- [broken link](

### heading without parent
`;

    expect(() => parseResumeMarkdown(md)).not.toThrow();
    const model = parseResumeMarkdown(md);

    expect(model.blocks.length).toBeGreaterThan(0);
  });
});
