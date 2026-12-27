import type { ReactNode } from "react";
import { Document, Page } from "@react-pdf/renderer";
import type { Style } from "@react-pdf/types";
import type { ResumeModel } from "@/lib/resume/types";
import type { PageSize } from "@/lib/state/types";

export function toPdfPageSize(pageSize: PageSize): "A4" | "LETTER" {
  return pageSize === "Letter" ? "LETTER" : "A4";
}

export interface ResumePageShellProps {
  model: ResumeModel;
  pageSize: PageSize;
  paper: string;
  pageStyle: Style;
  children: ReactNode;
}

/**
 * Shared single-column page wrapper for every resume theme. ATS rule: content
 * is a single vertical flow inside the Page body (no headers/footers/sidebars).
 */
export function ResumePageShell({
  model,
  pageSize,
  paper,
  pageStyle,
  children,
}: ResumePageShellProps) {
  return (
    <Document
      title={model.title || "Resume"}
      author={model.title || undefined}
      creator="Markdown CV"
      producer="Markdown CV"
    >
      <Page
        size={toPdfPageSize(pageSize)}
        wrap
        style={[
          { backgroundColor: paper, color: "#000000", flexDirection: "column" },
          pageStyle,
        ]}
      >
        {children}
      </Page>
    </Document>
  );
}
