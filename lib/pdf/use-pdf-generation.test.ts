import fs from "node:fs";
import path from "node:path";
import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { GeneratedPdf, ResumePdfInput } from "./generator";
import { PDF_DEBOUNCE_MS, usePdfGeneration } from "./use-pdf-generation";

const baseInput = {
  markdown: "# Jane Doe\n",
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
  pageSize: "A4" as const,
};

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });

  return { promise, resolve, reject };
}

describe("usePdfGeneration", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  async function flush() {
    await act(async () => {
      await Promise.resolve();
      await Promise.resolve();
    });
  }

  it("loads the PDF generator lazily so react-pdf stays out of the initial bundle", () => {
    const source = fs.readFileSync(
      path.join(process.cwd(), "lib", "pdf", "use-pdf-generation.ts"),
      "utf8",
    );

    expect(source).not.toMatch(
      /import\s+\{[^}]*generateResumePdfBlob[^}]*\}\s*from\s*["']\.\/generator["']/,
    );

    expect(source).toContain('import("./generator")');
  });

  it("debounces generation triggers (~300–400 ms) and keeps the previous blob while regenerating", async () => {
    const blob1 = new Blob(["pdf-1"], { type: "application/pdf" });
    const blob2 = new Blob(["pdf-2"], { type: "application/pdf" });
    const generate = vi.fn<(input: ResumePdfInput) => Promise<GeneratedPdf>>();
    const second = deferred<GeneratedPdf>();

    generate.mockResolvedValueOnce({ blob: blob1, pageCount: 1 });
    generate.mockReturnValueOnce(second.promise);
    const createObjectURL = vi
      .fn()
      .mockReturnValueOnce("blob:one")
      .mockReturnValueOnce("blob:two");
    const revokeObjectURL = vi.fn();

    const { result, rerender } = renderHook(
      (props: typeof baseInput) =>
        usePdfGeneration({
          ...props,
          generate,
          createObjectURL,
          revokeObjectURL,
        }),
      { initialProps: baseInput },
    );

    expect(result.current.status).toBe("pending");
    expect(result.current.blobUrl).toBeNull();

    // Not called before the debounce window.
    await act(async () => {
      vi.advanceTimersByTime(100);
    });

    expect(generate).not.toHaveBeenCalled();

    // Debounce window is ~300-400 ms.
    expect(PDF_DEBOUNCE_MS).toBeGreaterThanOrEqual(300);
    expect(PDF_DEBOUNCE_MS).toBeLessThanOrEqual(400);

    await act(async () => {
      vi.advanceTimersByTime(PDF_DEBOUNCE_MS);
    });

    await flush();

    expect(generate).toHaveBeenCalledTimes(1);
    expect(result.current.status).toBe("ready");
    expect(result.current.blobUrl).toBe("blob:one");
    expect(result.current.pageCount).toBe(1);

    // Edit markdown; timers should debounce repeated edits.
    rerender({ ...baseInput, markdown: "# Jane Doe\nA" });

    await act(async () => {
      vi.advanceTimersByTime(100);
    });

    rerender({ ...baseInput, markdown: "# Jane Doe\nAB" });

    await act(async () => {
      vi.advanceTimersByTime(100);
    });

    expect(generate).toHaveBeenCalledTimes(1);

    await act(async () => {
      vi.advanceTimersByTime(PDF_DEBOUNCE_MS);
    });

    expect(generate).toHaveBeenCalledTimes(2);
    expect(generate.mock.calls[1][0].markdown).toBe("# Jane Doe\nAB");

    // While regenerating, the previous preview stays available.
    expect(result.current.isGenerating).toBe(true);
    expect(result.current.blobUrl).toBe("blob:one");
    expect(result.current.blob).toBe(blob1);

    await act(async () => {
      second.resolve({ blob: blob2, pageCount: 2 });
    });

    await flush();

    expect(result.current.status).toBe("ready");
    expect(result.current.blobUrl).toBe("blob:two");
    expect(result.current.pageCount).toBe(2);
    expect(result.current.blob).toBe(blob2);
    // Old URL is revoked after the swap.
    expect(revokeObjectURL).toHaveBeenCalledWith("blob:one");
    expect(revokeObjectURL).not.toHaveBeenCalledWith("blob:two");
  });

  it("does not generate while disabled and starts when enabled", async () => {
    const generate = vi.fn(async () => ({
      blob: new Blob(["pdf"], { type: "application/pdf" }),
      pageCount: 1,
    }));
    const { result, rerender } = renderHook(
      (props: { enabled: boolean }) =>
        usePdfGeneration({
          ...baseInput,
          enabled: props.enabled,
          generate,
          createObjectURL: () => "blob:ready",
          revokeObjectURL: vi.fn(),
        }),
      { initialProps: { enabled: false } },
    );

    await act(async () => {
      vi.advanceTimersByTime(PDF_DEBOUNCE_MS * 2);
    });

    await flush();

    expect(generate).not.toHaveBeenCalled();
    expect(result.current.blobUrl).toBeNull();

    rerender({ enabled: true });

    await act(async () => {
      vi.advanceTimersByTime(PDF_DEBOUNCE_MS);
    });

    await flush();

    expect(generate).toHaveBeenCalledTimes(1);
    expect(result.current.status).toBe("ready");
  });

  it("recovers from generation errors without losing the previous blob and retries on the next change", async () => {
    const blob1 = new Blob(["pdf-1"], { type: "application/pdf" });
    const blob2 = new Blob(["pdf-2"], { type: "application/pdf" });
    const generate = vi
      .fn<(input: ResumePdfInput) => Promise<GeneratedPdf>>()
      .mockResolvedValueOnce({ blob: blob1, pageCount: 1 })
      .mockRejectedValueOnce(new Error("boom"))
      .mockResolvedValueOnce({ blob: blob2, pageCount: 1 });
    const createObjectURL = vi
      .fn()
      .mockReturnValueOnce("blob:one")
      .mockReturnValueOnce("blob:two");
    const revokeObjectURL = vi.fn();

    const { result, rerender } = renderHook(
      (props: typeof baseInput) =>
        usePdfGeneration({
          ...props,
          generate,
          createObjectURL,
          revokeObjectURL,
        }),
      { initialProps: baseInput },
    );

    await act(async () => {
      vi.advanceTimersByTime(PDF_DEBOUNCE_MS);
    });

    await flush();
    expect(result.current.status).toBe("ready");
    expect(result.current.blobUrl).toBe("blob:one");

    // Trigger a failing generation.
    rerender({ ...baseInput, markdown: "# Jane Doe\nBroken" });

    await act(async () => {
      vi.advanceTimersByTime(PDF_DEBOUNCE_MS);
    });

    await flush();

    expect(result.current.status).toBe("error");
    expect(result.current.error).toBe("boom");
    expect(result.current.isGenerating).toBe(false);
    // Previous preview URL and blob remain available.
    expect(result.current.blobUrl).toBe("blob:one");
    expect(result.current.blob).toBe(blob1);

    // A subsequent edit retries and clears the error.
    rerender({ ...baseInput, markdown: "# Jane Doe\nFixed" });

    await act(async () => {
      vi.advanceTimersByTime(PDF_DEBOUNCE_MS);
    });

    await flush();

    expect(generate).toHaveBeenCalledTimes(3);
    expect(result.current.status).toBe("ready");
    expect(result.current.error).toBeNull();
    expect(result.current.blobUrl).toBe("blob:two");
    expect(result.current.blob).toBe(blob2);
    expect(revokeObjectURL).toHaveBeenCalledWith("blob:one");
  });

  it("revokes the active blob URL on unmount", async () => {
    const blob = new Blob(["pdf"], { type: "application/pdf" });
    const generate = vi.fn().mockResolvedValue({ blob, pageCount: 1 });
    const createObjectURL = vi.fn().mockReturnValue("blob:active");
    const revokeObjectURL = vi.fn();

    const { result, unmount } = renderHook(() =>
      usePdfGeneration({
        ...baseInput,
        generate,
        createObjectURL,
        revokeObjectURL,
      }),
    );

    await act(async () => {
      vi.advanceTimersByTime(PDF_DEBOUNCE_MS);
    });

    await flush();
    expect(result.current.blobUrl).toBe("blob:active");

    act(() => unmount());
    expect(revokeObjectURL).toHaveBeenCalledWith("blob:active");
  });
});
