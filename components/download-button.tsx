"use client";

import { useState } from "react";
import { Download, X } from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { DEFAULT_PDF_FILENAME, getResumePdfFilename } from "@/lib/pdf/filename";
import { cn } from "@/lib/utils";

function isIosDevice(): boolean {
  if (typeof navigator === "undefined") {
    return false;
  }

  return (
    /iP(ad|hone|od)/.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1)
  );
}

function clickDownloadAnchor(href: string, filename: string): void {
  const anchor = document.createElement("a");

  anchor.href = href;
  anchor.download = filename;
  anchor.rel = "noopener";
  anchor.style.position = "fixed";
  anchor.style.left = "-9999px";
  document.body.appendChild(anchor);
  anchor.click();
  // Keep the anchor attached briefly so Safari starts the download reliably.
  window.setTimeout(() => anchor.remove(), 1000);
}

export function downloadBlobUrl(blobUrl: string, filename: string): void {
  clickDownloadAnchor(blobUrl, filename);
}

function canSharePdf(file: File): boolean {
  return (
    typeof navigator !== "undefined" &&
    typeof navigator.share === "function" &&
    typeof navigator.canShare === "function" &&
    navigator.canShare({ files: [file] })
  );
}

export interface DownloadButtonProps {
  title: string;
  blobUrl: string | null;
  blob: Blob | null;
  pageCount: number;
  className?: string;
  onDownload?: (filename: string) => void;
  onPrepare?: () => void;
}

export function DownloadButton({
  title,
  blobUrl,
  blob,
  pageCount,
  className,
  onDownload,
  onPrepare,
}: DownloadButtonProps) {
  const [warningOpen, setWarningOpen] = useState(false);
  const { filename, isFallback } = getResumePdfFilename(title);
  const missingPdf = !blobUrl || !blob || pageCount < 1;
  const disabled = missingPdf && !onPrepare;

  const performDownload = () => {
    if (!blobUrl || !blob) {
      return;
    }

    if (isIosDevice()) {
      const file = new File([blob], filename, { type: "application/pdf" });

      if (canSharePdf(file)) {
        void navigator
          .share({ files: [file], title: filename })
          .catch((error: unknown) => {
            if (!(
              error instanceof DOMException && error.name === "AbortError"
            )) {
              downloadBlobUrl(blobUrl, filename);
            }
          });

        onDownload?.(filename);

        return;
      }
    }

    downloadBlobUrl(blobUrl, filename);
    onDownload?.(filename);
  };

  const handleClick = () => {
    if (disabled) {
      return;
    }

    if (missingPdf) {
      onPrepare?.();

      return;
    }

    if (isFallback) {
      setWarningOpen(true);

      return;
    }

    performDownload();
  };

  return (
    <>
      <Button
        type="button"
        onClick={handleClick}
        disabled={disabled}
        className={cn(className)}
        data-testid="download-button"
      >
        <Download aria-hidden="true" />
        Download
      </Button>

      <AlertDialog open={warningOpen} onOpenChange={setWarningOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Use default filename?</AlertDialogTitle>
            <AlertDialogDescription>
              No usable top-level heading was found. The PDF will be downloaded
              as {DEFAULT_PDF_FILENAME}.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel asChild>
              <Button variant="secondary" data-testid="download-warning-cancel">
                <X aria-hidden="true" />
                Cancel
              </Button>
            </AlertDialogCancel>
            <AlertDialogAction asChild>
              <Button
                onClick={performDownload}
                data-testid="download-warning-confirm"
              >
                <Download aria-hidden="true" />
                Download
              </Button>
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
