import { describe, expect, it } from "vitest";
import { EXAMPLE_RESUME } from "./example";
import { inlineToPlainText, parseResumeMarkdown } from "./parse";
import type { Inline, ResumeBlock } from "./types";

function collectLinks(blocks: ResumeBlock[], out: Inline[] = []): Inline[] {
  const walkInline = (nodes: Inline[]) => {
    for (const node of nodes) {
      if (node.type === "link") {
        out.push(node);
        walkInline(node.children);
      } else if (node.type === "strong" || node.type === "emphasis") {
        walkInline(node.children);
      }
    }
  };

  for (const block of blocks) {
    if (block.type === "paragraph") {
      walkInline(block.content);
    } else if (block.type === "name") {
      walkInline(block.text);
    } else if (block.type === "section") {
      walkInline(block.title);
      collectLinks(block.children, out);
    } else if (block.type === "list") {
      block.items.forEach(walkInline);
    }
  }

  return out;
}

function collectSectionTitles(
  blocks: ResumeBlock[],
  out: string[] = [],
): string[] {
  for (const block of blocks) {
    if (block.type === "section") {
      out.push(inlineToPlainText(block.title));
      collectSectionTitles(block.children, out);
    }
  }

  return out;
}

describe("EXAMPLE_RESUME", () => {
  it("is plain Markdown that parses into a non-empty model with expected headings and links", () => {
    const model = parseResumeMarkdown(EXAMPLE_RESUME);

    expect(model.title).toBe("Nikolas Silva");
    expect(model.blocks.length).toBeGreaterThan(0);

    const sections = collectSectionTitles(model.blocks);

    expect(sections).toEqual(
      expect.arrayContaining(["Experience", "Languages", "Education", "FIAP"]),
    );

    expect(sections).not.toContain("About");
    expect(sections).not.toContain("Skills");
    expect(sections).not.toContain("Selected Projects");
    const plain = JSON.stringify(model);

    expect(plain).not.toContain("Desenvolvedor Front-end Sênior — Estapar");
    expect(plain).not.toContain("Analista de Negócios — Westwing Brasil");

    expect(plain).toContain(
      "Software Engineering Specialist — Grupo Casas Bahia",
    );

    expect(plain).toContain("mai. de 2021 – dez. de 2023");
    expect(plain).toContain("(11) 99999-9999");
    expect(plain).not.toContain("+55");
    expect(plain).toContain("Software Engineer");
    const headlineBlock = model.blocks[1];

    expect(headlineBlock.type).toBe("paragraph");

    if (headlineBlock.type !== "paragraph") {
      throw new Error("expected headline paragraph");
    }

    expect(headlineBlock.content).toHaveLength(1);
    expect(headlineBlock.content[0].type).toBe("strong");
    expect(inlineToPlainText(headlineBlock.content)).toBe("Software Engineer");
    const contactBlock = model.blocks[2];

    expect(contactBlock.type).toBe("paragraph");

    if (contactBlock.type !== "paragraph") {
      throw new Error("expected contact paragraph");
    }

    expect(inlineToPlainText(contactBlock.content)).toContain(
      "São Paulo, Brasil",
    );

    expect(plain).toContain("Tecnólogo, Sistemas para Internet");

    expect(plain.indexOf('"Education"')).toBeLessThan(
      plain.indexOf('"Languages"'),
    );

    expect(plain).toContain("Inglês");
    expect(plain).toContain("Intermediário");
    expect(plain).toContain("Português");
    expect(plain).toContain("Nativo");

    const links = collectLinks(model.blocks);
    const urls = links.map((l) => (l.type === "link" ? l.url : ""));

    expect(urls).toEqual(
      expect.arrayContaining([
        "mailto:contato@nkls.dev",
        "https://www.linkedin.com/in/nikolvs/",
        "https://github.com/nikolvs",
      ]),
    );
  });
});
