export const DEFAULT_PDF_FILENAME = "Resume-CV.pdf";

export interface PdfFilenameResult {
  filename: string;
  isFallback: boolean;
}

/**
 * Converts a resume heading to Pascal Kebab Case: words are split on
 * whitespace/punctuation, each word is capitalized, and words are joined by
 * hyphens. Returns the default Resume-CV.pdf filename when no usable heading
 * text remains.
 */
export function getResumePdfFilename(
  heading: string | null | undefined,
): PdfFilenameResult {
  const words = (heading ?? "").match(/[\p{L}\p{N}]+/gu) ?? [];

  if (words.length === 0) {
    return { filename: DEFAULT_PDF_FILENAME, isFallback: true };
  }

  const formatted = words
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join("-");

  return { filename: `${formatted}-CV.pdf`, isFallback: false };
}
