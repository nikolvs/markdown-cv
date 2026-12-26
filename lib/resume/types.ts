export type Inline =
  | { type: "text"; text: string }
  | { type: "strong"; children: Inline[] }
  | { type: "emphasis"; children: Inline[] }
  | { type: "link"; url: string; children: Inline[] }
  | { type: "code"; text: string };

export type ResumeBlock =
  | { type: "name"; text: Inline[] }
  | { type: "section"; title: Inline[]; children: ResumeBlock[] }
  | { type: "paragraph"; content: Inline[] }
  | { type: "list"; ordered: boolean; items: Inline[][] };

export interface ResumeModel {
  /** Plain text of the first top-level `#` heading, or empty string when absent. */
  title: string;
  blocks: ResumeBlock[];
}
