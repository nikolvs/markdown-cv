import { unified } from "unified";
import remarkParse from "remark-parse";
import type { List, ListItem, PhrasingContent, Root, RootContent } from "mdast";
import type { Inline, ResumeBlock, ResumeModel } from "./types";

const ALLOWED_LINK = /^(https?:\/\/|mailto:|tel:)/i;

function sanitizeUrl(url: string | undefined | null): string | null {
  if (!url) {
    return null;
  }

  const trimmed = url.trim();

  return ALLOWED_LINK.test(trimmed) ? trimmed : null;
}

export function inlineToPlainText(inlines: Inline[]): string {
  return inlines
    .map((inline) => {
      switch (inline.type) {
        case "text":
        case "code":
          return inline.text;
        case "strong":
        case "emphasis":
        case "link":
          return inlineToPlainText(inline.children);
      }
    })
    .join("");
}

function convertInline(nodes: PhrasingContent[]): Inline[] {
  const out: Inline[] = [];

  for (const node of nodes) {
    switch (node.type) {
      case "text":
        if (node.value) {
          out.push({ type: "text", text: node.value });
        }

        break;
      case "strong":
        out.push({ type: "strong", children: convertInline(node.children) });
        break;
      case "emphasis":
        out.push({ type: "emphasis", children: convertInline(node.children) });
        break;
      case "inlineCode":
        out.push({ type: "code", text: node.value });
        break;
      case "link": {
        const url = sanitizeUrl(node.url);

        if (url) {
          out.push({
            type: "link",
            url,
            children: convertInline(node.children),
          });
        } else {
          // Unsafe or unsupported schemes keep their visible text but are not links.
          out.push(...convertInline(node.children));
        }

        break;
      }

      case "break":
        out.push({ type: "text", text: " " });
        break;
      case "html":
      case "image":
      case "imageReference":
        // Raw HTML and images are intentionally dropped.
        break;
      default:
        if ("value" in node && typeof node.value === "string") {
          out.push({ type: "text", text: node.value });
        }
    }
  }

  return out;
}

function appendItemContent(content: Inline[], next: Inline[]) {
  if (next.length === 0) {
    return;
  }

  if (content.length > 0) {
    content.push({ type: "text", text: " " });
  }

  content.push(...next);
}

function collectListItem(listItem: ListItem, items: Inline[][]) {
  const content: Inline[] = [];
  const nestedLists: List[] = [];

  for (const child of listItem.children) {
    if (child.type === "paragraph") {
      appendItemContent(content, convertInline(child.children));
    } else if (child.type === "list") {
      nestedLists.push(child);
    } else if ("children" in child && Array.isArray(child.children)) {
      appendItemContent(
        content,
        convertInline(child.children as PhrasingContent[]),
      );
    }
  }

  if (content.length > 0) {
    items.push(content);
  }

  for (const nested of nestedLists) {
    for (const nestedItem of nested.children) {
      collectListItem(nestedItem, items);
    }
  }
}

export function parseResumeMarkdown(markdown: string): ResumeModel {
  const blocks: ResumeBlock[] = [];
  let current: ResumeBlock[] = blocks;
  let currentSection: Extract<ResumeBlock, { type: "section" }> | null = null;

  const handleNode = (node: RootContent) => {
    switch (node.type) {
      case "heading": {
        const inline = convertInline(node.children);

        if (node.depth === 1) {
          blocks.push({ type: "name", text: inline });
          current = blocks;
          currentSection = null;
        } else if (node.depth === 2) {
          const section: Extract<ResumeBlock, { type: "section" }> = {
            type: "section",
            title: inline,
            children: [],
          };

          blocks.push(section);
          currentSection = section;
          current = section.children;
        } else {
          const siblingContainer = currentSection
            ? currentSection.children
            : blocks;
          const section: Extract<ResumeBlock, { type: "section" }> = {
            type: "section",
            title: inline,
            children: [],
          };

          siblingContainer.push(section);
          current = section.children;
        }

        break;
      }

      case "paragraph": {
        current.push({
          type: "paragraph",
          content: convertInline(node.children),
        });

        break;
      }

      case "list": {
        const items: Inline[][] = [];

        for (const item of node.children) {
          collectListItem(item, items);
        }

        current.push({ type: "list", ordered: Boolean(node.ordered), items });
        break;
      }

      case "code": {
        current.push({
          type: "paragraph",
          content: [{ type: "code", text: node.value }],
        });

        break;
      }

      case "blockquote": {
        for (const child of node.children) {
          handleNode(child as RootContent);
        }

        break;
      }

      default:
        // thematic breaks, definitions, html blocks, etc. are not rendered.
        break;
    }
  };

  try {
    const tree = unified()
      .use(remarkParse)
      .parse(markdown ?? "") as Root;

    for (const node of tree.children) {
      handleNode(node);
    }
  } catch {
    return { title: "", blocks: [] };
  }

  const firstHeading = blocks.find(
    (block): block is Extract<ResumeBlock, { type: "name" }> =>
      block.type === "name",
  );

  return {
    title: firstHeading ? inlineToPlainText(firstHeading.text) : "",
    blocks,
  };
}
