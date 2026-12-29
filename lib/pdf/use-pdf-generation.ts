"use client";

import { useEffect, useRef, useState } from "react";
import type { GeneratedPdf, ResumePdfInput } from "./generator";

// Lazy so the @react-pdf/renderer chunk is fetched after first paint.
const generateResumePdfBlob = async (
  input: ResumePdfInput,
): Promise<GeneratedPdf> => {
  const { generateResumePdfBlob: generate } = await import("./generator");

  return generate(input);
};

export type PdfGenerationStatus = "pending" | "ready" | "error";

export interface PdfGenerationState {
  status: PdfGenerationStatus;
  isGenerating: boolean;
  blob: Blob | null;
  blobUrl: string | null;
  pageCount: number;
  error: string | null;
}

export interface UsePdfGenerationOptions extends ResumePdfInput {
  enabled?: boolean;
  debounceMs?: number;
  generate?: (input: ResumePdfInput) => Promise<GeneratedPdf>;
  createObjectURL?: (blob: Blob) => string;
  revokeObjectURL?: (url: string) => void;
}

export const PDF_DEBOUNCE_MS = 350;

const INITIAL_STATE: PdfGenerationState = {
  status: "pending",
  isGenerating: true,
  blob: null,
  blobUrl: null,
  pageCount: 0,
  error: null,
};

export function usePdfGeneration(
  options: UsePdfGenerationOptions,
): PdfGenerationState {
  const {
    markdown,
    themeId,
    colors,
    fontId,
    pageSize,
    enabled = true,
    debounceMs = PDF_DEBOUNCE_MS,
    generate,
    createObjectURL,
    revokeObjectURL,
  } = options;

  const [state, setState] = useState<PdfGenerationState>(INITIAL_STATE);
  const currentUrlRef = useRef<string | null>(null);
  const requestIdRef = useRef(0);
  const mountedRef = useRef(true);

  const generateRef = useRef(generate ?? generateResumePdfBlob);
  const createUrlRef = useRef(
    createObjectURL ?? ((blob: Blob) => URL.createObjectURL(blob)),
  );
  const revokeUrlRef = useRef(
    revokeObjectURL ?? ((url: string) => URL.revokeObjectURL(url)),
  );

  generateRef.current = generate ?? generateResumePdfBlob;

  createUrlRef.current =
    createObjectURL ?? ((blob: Blob) => URL.createObjectURL(blob));

  revokeUrlRef.current =
    revokeObjectURL ?? ((url: string) => URL.revokeObjectURL(url));

  useEffect(() => {
    mountedRef.current = true;

    return () => {
      mountedRef.current = false;
      requestIdRef.current += 1;
      const url = currentUrlRef.current;

      if (url) {
        currentUrlRef.current = null;
        revokeUrlRef.current(url);
      }
    };
  }, []);

  useEffect(() => {
    if (!enabled) {
      return;
    }

    const requestId = ++requestIdRef.current;
    let cancelled = false;

    setState((prev) => ({ ...prev, isGenerating: true }));

    const runGeneration = async () => {
      if (!mountedRef.current || cancelled) {
        return;
      }

      try {
        const result = await generateRef.current({
          markdown,
          themeId,
          colors,
          fontId,
          pageSize,
        });

        if (
          !mountedRef.current ||
          cancelled ||
          requestId !== requestIdRef.current
        ) {
          return;
        }

        const newUrl = createUrlRef.current(result.blob);
        const oldUrl = currentUrlRef.current;

        currentUrlRef.current = newUrl;

        setState({
          status: "ready",
          isGenerating: false,
          blob: result.blob,
          blobUrl: newUrl,
          pageCount: result.pageCount,
          error: null,
        });

        if (oldUrl && oldUrl !== newUrl) {
          queueMicrotask(() => revokeUrlRef.current(oldUrl));
        }
      } catch (error) {
        if (
          !mountedRef.current ||
          cancelled ||
          requestId !== requestIdRef.current
        ) {
          return;
        }

        setState((prev) => ({
          ...prev,
          status: "error",
          isGenerating: false,
          error:
            error instanceof Error
              ? error.message
              : "Failed to generate PDF preview",
        }));
      }
    };

    const timer = setTimeout(() => {
      void runGeneration();
    }, debounceMs);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [enabled, markdown, themeId, colors, fontId, pageSize, debounceMs]);

  return state;
}
