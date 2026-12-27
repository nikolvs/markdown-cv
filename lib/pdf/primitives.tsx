import { Link, Text, View } from "@react-pdf/renderer";
import type { Style } from "@react-pdf/types";
import type { Inline, ResumeBlock, ResumeModel } from "@/lib/resume/types";

/**
 * Theme-provided styles consumed by the shared ATS-safe resume primitives.
 * Themes own typography, spacing, and token colors; primitives own structure,
 * source-order flow, literal bullets, and real link annotations.
 */
export interface ResumePrimitiveStyles {
  container?: Style;
  name: Style;
  headline: Style;
  section: Style;
  sectionTitle: Style;
  subsection: Style;
  subsectionTitle: Style;
  paragraph: Style;
  list: Style;
  listItem: Style;
  bullet: Style;
  listItemText: Style;
  strong: Style;
  emphasis: Style;
  code: Style;
  link: Style;
}

function renderInline(nodes: Inline[], styles: ResumePrimitiveStyles) {
  return nodes.map((node, index) => {
    switch (node.type) {
      case "text":
        return <Text key={index}>{node.text}</Text>;
      case "strong":
        return (
          <Text key={index} style={styles.strong}>
            {renderInline(node.children, styles)}
          </Text>
        );
      case "emphasis":
        return (
          <Text key={index} style={styles.emphasis}>
            {renderInline(node.children, styles)}
          </Text>
        );
      case "code":
        return (
          <Text key={index} style={styles.code}>
            {node.text}
          </Text>
        );
      case "link":
        return (
          <Link key={index} src={node.url} style={styles.link}>
            {renderInline(node.children, styles)}
          </Link>
        );
    }
  });
}

function renderBlock(
  block: ResumeBlock,
  level: number,
  styles: ResumePrimitiveStyles,
  key: number,
  isHeadline = false,
) {
  switch (block.type) {
    case "name":
      return (
        <Text key={key} style={styles.name}>
          {renderInline(block.text, styles)}
        </Text>
      );
    case "section": {
      const isTopLevel = level === 0;

      return (
        <View key={key} style={isTopLevel ? styles.section : styles.subsection}>
          <Text
            style={isTopLevel ? styles.sectionTitle : styles.subsectionTitle}
          >
            {renderInline(block.title, styles)}
          </Text>
          {block.children.map((child, index) =>
            renderBlock(child, level + 1, styles, index),
          )}
        </View>
      );
    }

    case "paragraph":
      return (
        <Text
          key={key}
          style={
            isHeadline
              ? (styles.headline ?? styles.paragraph)
              : styles.paragraph
          }
        >
          {renderInline(block.content, styles)}
        </Text>
      );
    case "list":
      return (
        <View key={key} style={styles.list}>
          {block.items.map((item, index) => (
            <View key={index} style={styles.listItem}>
              <Text style={styles.bullet}>
                {block.ordered ? `${index + 1}.` : "•"}
              </Text>
              <Text style={styles.listItemText}>
                {renderInline(item, styles)}
              </Text>
            </View>
          ))}
        </View>
      );
  }
}

function isHeadlineBlock(
  block: ResumeBlock,
  previous: ResumeBlock | undefined,
): boolean {
  return (
    previous?.type === "name" &&
    block.type === "paragraph" &&
    block.content.length === 1 &&
    block.content[0].type === "strong"
  );
}

export function ResumeDocumentBody({
  model,
  styles,
}: {
  model: ResumeModel;
  styles: ResumePrimitiveStyles;
}) {
  return (
    <View style={styles.container}>
      {model.blocks.map((block, index) =>
        renderBlock(
          block,
          0,
          styles,
          index,
          isHeadlineBlock(block, model.blocks[index - 1]),
        ),
      )}
    </View>
  );
}
