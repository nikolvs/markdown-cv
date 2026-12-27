import { describe, expect, it } from "vitest";
import { DEFAULT_PDF_FILENAME, getResumePdfFilename } from "./filename";

describe("getResumePdfFilename", () => {
  it("converts headings to Pascal Kebab Case plus -CV.pdf", () => {
    expect(getResumePdfFilename("Jane Doe")).toEqual({
      filename: "Jane-Doe-CV.pdf",
      isFallback: false,
    });

    expect(getResumePdfFilename("maria clara oliveira santos")).toEqual({
      filename: "Maria-Clara-Oliveira-Santos-CV.pdf",
      isFallback: false,
    });
  });

  it("handles punctuation and extra whitespace", () => {
    expect(getResumePdfFilename("  Jane   Doe  ").filename).toBe(
      "Jane-Doe-CV.pdf",
    );

    expect(getResumePdfFilename("Jane-Doe").filename).toBe("Jane-Doe-CV.pdf");

    expect(getResumePdfFilename("Dr. Jane O'Connor, PhD").filename).toBe(
      "Dr-Jane-O-Connor-Phd-CV.pdf",
    );

    expect(getResumePdfFilename("Jane_Doe (Resume)").filename).toBe(
      "Jane-Doe-Resume-CV.pdf",
    );

    expect(getResumePdfFilename("José Álvarez").filename).toBe(
      "José-Álvarez-CV.pdf",
    );
  });

  it("falls back to Resume-CV.pdf when there is no usable heading", () => {
    for (const heading of ["", "   ", "!!!", "—", null, undefined]) {
      expect(getResumePdfFilename(heading)).toEqual({
        filename: DEFAULT_PDF_FILENAME,
        isFallback: true,
      });
    }
  });
});
