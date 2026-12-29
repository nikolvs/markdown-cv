"use client";

import { memo, useCallback, useEffect, useRef, useState } from "react";
import type { PdfGenerationStatus } from "@/lib/pdf/use-pdf-generation";
import type { PageSize } from "@/lib/state/types";
import { cn } from "@/lib/utils";

const PAGE_RATIOS: Record<PageSize, number> = {
  A4: 841.89 / 595.28,
  Letter: 792 / 612,
};

// Match the Penpot preview design: page centered on the canvas with visible margin.
const MAX_PAGE_WIDTH = 760;
const CONTAINER_PADDING = 12;
// Crop the browser PDF viewer's own page border from view while keeping the page area.
const VIEWER_EDGE_CROP = 12;
// The viewer also paints a ~5px dark shadow along the bottom page edge.
const VIEWER_BOTTOM_CROP = 6;

export interface PreviewPaneProps {
  blobUrl: string | null;
  status: PdfGenerationStatus;
  isGenerating: boolean;
  error: string | null;
  pageCount: number;
  pageSize: PageSize;
  paperColor: string;
  fitPageHeight?: boolean;
  className?: string;
}

function PreviewPaneComponent({
  blobUrl,
  status,
  isGenerating,
  error,
  pageCount,
  pageSize,
  paperColor,
  fitPageHeight = false,
  className,
}: PreviewPaneProps) {
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const scrollTopRef = useRef(0);
  const pendingRestoreRef = useRef<number | null>(null);
  const previousUrlRef = useRef<string | null>(null);
  const [scrollWidth, setScrollWidth] = useState(0);
  const [heightCapWidth, setHeightCapWidth] = useState(MAX_PAGE_WIDTH);
  const [loadedUrl, setLoadedUrl] = useState<string | null>(null);
  const [frameMetrics, setFrameMetrics] = useState(() => ({
    blobUrl,
    pageSize,
    pageCount,
  }));

  // Keep the previous frame size until the new blob arrives so changing page
  // size does not repaint the visible PDF viewer at the wrong dimensions.
  if (frameMetrics.blobUrl !== blobUrl) {
    setFrameMetrics({ blobUrl, pageSize, pageCount });
  }

  // Capture prior scroll offset when the blob URL changes so it can be
  // restored after the new PDF frame loads.
  useEffect(() => {
    if (
      previousUrlRef.current &&
      blobUrl &&
      previousUrlRef.current !== blobUrl
    ) {
      pendingRestoreRef.current = scrollTopRef.current;
    } else if (!previousUrlRef.current && blobUrl) {
      pendingRestoreRef.current = null;
    }

    previousUrlRef.current = blobUrl;
  }, [blobUrl]);

  // Measure the scroll container so the frame is tall enough for all pages and
  // the scroll offset lives in our own container across regenerations.
  useEffect(() => {
    const el = scrollRef.current;

    if (!el) {
      return;
    }

    const update = () => setScrollWidth(el.clientWidth);

    update();

    if (typeof ResizeObserver !== "undefined") {
      const observer = new ResizeObserver(update);

      observer.observe(el);

      return () => observer.disconnect();
    }

    window.addEventListener("resize", update);

    return () => window.removeEventListener("resize", update);
  }, [blobUrl]);

  // Capture the mobile one-page height cap when a new PDF arrives so browser
  // toolbar height changes do not resize the visible iframe.
  useEffect(() => {
    if (!fitPageHeight) {
      return;
    }

    const el = scrollRef.current;

    if (!el || el.clientHeight <= 0) {
      return;
    }

    setHeightCapWidth(
      Math.max(
        160,
        Math.floor(
          (el.clientHeight - CONTAINER_PADDING * 2) /
            PAGE_RATIOS[frameMetrics.pageSize],
        ),
      ),
    );
  }, [blobUrl, fitPageHeight, frameMetrics.pageSize]);

  const handleScroll = useCallback(() => {
    if (scrollRef.current) {
      scrollTopRef.current = scrollRef.current.scrollTop;
    }
  }, []);

  const handleFrameLoad = useCallback(() => {
    setLoadedUrl(blobUrl);

    const target = pendingRestoreRef.current;

    if (target !== null && scrollRef.current) {
      scrollRef.current.scrollTop = target;
      scrollTopRef.current = scrollRef.current.scrollTop;
      pendingRestoreRef.current = null;
    }
  }, [blobUrl]);

  const baseWidth =
    scrollWidth > 0
      ? Math.min(
          MAX_PAGE_WIDTH,
          Math.max(160, scrollWidth - CONTAINER_PADDING * 2),
        )
      : 540;
  const frameWidth = Math.min(
    baseWidth,
    fitPageHeight ? heightCapWidth : MAX_PAGE_WIDTH,
  );
  const frameHeight = Math.ceil(
    frameWidth *
      PAGE_RATIOS[frameMetrics.pageSize] *
      Math.max(1, frameMetrics.pageCount),
  );

  const frameSrc = blobUrl ? `${blobUrl}#toolbar=0&navpanes=0` : undefined;
  const frameLoaded = blobUrl !== null && loadedUrl === blobUrl;

  return (
    <div
      className={cn(
        "relative flex h-full min-h-0 w-full flex-col overflow-hidden bg-canvas",
        className,
      )}
      data-testid="preview-pane"
    >
      {isGenerating ? (
        <div
          role="progressbar"
          aria-label="Regenerating preview"
          data-testid="preview-loader"
          className="pointer-events-none absolute inset-x-0 top-0 z-30 h-0.5 overflow-hidden bg-primary/20"
        >
          <div className="mdcv-preview-loader-bar h-full w-1/3 bg-primary motion-reduce:w-full motion-reduce:opacity-60" />
        </div>
      ) : null}

      {error ? (
        <div
          role="alert"
          data-testid="preview-error"
          className="absolute inset-x-3 top-3 z-20 border border-destructive/40 bg-raised px-3 py-2 text-xs text-destructive"
        >
          Could not update the PDF preview. {error ? `(${error}) ` : ""}Edit the
          content or settings to retry.
        </div>
      ) : null}

      {!blobUrl && status === "pending" ? (
        <div
          data-testid="preview-skeleton"
          className="flex flex-1 items-center justify-center text-xs text-muted-foreground"
        >
          Generating preview…
        </div>
      ) : null}

      {!blobUrl && status === "error" ? (
        <div
          data-testid="preview-empty-error"
          className="flex flex-1 items-center justify-center px-6 text-center text-xs text-muted-foreground"
        >
          Preview unavailable. Edit the content or settings to retry.
        </div>
      ) : null}

      {blobUrl ? (
        <>
          <div
            ref={scrollRef}
            onScroll={handleScroll}
            data-testid="preview-scroll"
            className="min-h-0 flex-1 overflow-auto bg-canvas p-3"
          >
            <div
              data-testid="pdf-page-frame"
              className="relative mx-auto overflow-hidden bg-white"
              style={{
                width: `${frameWidth}px`,
                maxWidth: "100%",
                height: `${Math.max(1, frameHeight - VIEWER_BOTTOM_CROP)}px`,
                backgroundColor: paperColor,
                boxShadow: "0 4px 18px rgba(0, 0, 0, 0.18)",
              }}
            >
              <iframe
                data-testid="pdf-iframe"
                src={frameSrc}
                title="Resume PDF preview"
                onLoad={handleFrameLoad}
                style={{
                  position: "absolute",
                  left: `-${VIEWER_EDGE_CROP}px`,
                  top: `-${VIEWER_EDGE_CROP}px`,
                  width: `${frameWidth + VIEWER_EDGE_CROP * 2}px`,
                  height: `${frameHeight + VIEWER_EDGE_CROP * 2}px`,
                }}
                className={cn(
                  "block border-0",
                  frameLoaded
                    ? "mdcv-preview-frame-ready opacity-100"
                    : "opacity-0",
                )}
              />
              <div
                aria-hidden="true"
                data-testid="pdf-edge-mask"
                className="pointer-events-none absolute inset-0 z-10"
                style={{ boxShadow: `inset 0 0 0 4px ${paperColor}` }}
              />
            </div>
          </div>
          <a
            href={blobUrl}
            target="_blank"
            rel="noopener noreferrer"
            data-testid="open-pdf-link"
            className="absolute right-3 top-3 z-10 border border-border bg-raised px-2.5 py-1 text-xs font-medium text-foreground md:hidden"
          >
            Open PDF
          </a>
        </>
      ) : null}
    </div>
  );
}

/** Memoized so typing in the editor does not rerender the preview pane. */
export const PreviewPane = memo(PreviewPaneComponent);
