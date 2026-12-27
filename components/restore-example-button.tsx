"use client";

import { useState } from "react";
import { RotateCcw, X } from "lucide-react";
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
import { cn } from "@/lib/utils";

export interface RestoreExampleButtonProps {
  onRestore: () => void;
  className?: string;
  iconOnly?: boolean;
}

export function RestoreExampleButton({
  onRestore,
  className,
  iconOnly = false,
}: RestoreExampleButtonProps) {
  const [open, setOpen] = useState(false);

  return (
    <>
      {iconOnly ? (
        <Button
          variant="ghost"
          size="icon"
          aria-label="Restore example"
          title="Restore example"
          onClick={() => setOpen(true)}
          data-testid="restore-button"
          className={cn(
            "rounded-full border-0 bg-transparent p-0 hover:bg-(--icon-bg) [&_svg]:size-4",
            className,
          )}
        >
          <RotateCcw aria-hidden="true" />
        </Button>
      ) : (
        <Button
          variant="secondary"
          onClick={() => setOpen(true)}
          className={cn(className)}
          data-testid="restore-button"
        >
          <RotateCcw aria-hidden="true" />
          Restore example
        </Button>
      )}

      <AlertDialog open={open} onOpenChange={setOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Restore example?</AlertDialogTitle>
            <AlertDialogDescription>
              This replaces your current Markdown with the example resume. Your
              theme settings stay unchanged.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel asChild>
              <Button variant="secondary" data-testid="restore-cancel">
                <X aria-hidden="true" />
                Cancel
              </Button>
            </AlertDialogCancel>
            <AlertDialogAction asChild>
              <Button
                variant="destructive"
                onClick={onRestore}
                data-testid="restore-confirm"
              >
                <RotateCcw aria-hidden="true" />
                Restore
              </Button>
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
