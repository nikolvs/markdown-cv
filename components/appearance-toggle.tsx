"use client";

import { Button } from "@/components/ui/button";
import { Moon, Sun } from "lucide-react";
import type { AppAppearance } from "@/lib/state/types";
import { cn } from "@/lib/utils";

export interface AppearanceToggleProps {
  appearance: AppAppearance;
  onToggle: () => void;
  size?: "sm" | "lg";
  className?: string;
}

/**
 * Icon-only appearance toggle. Transparent at rest; hover shows a full-circle
 * opaque background; no border.
 */
export function AppearanceToggle({
  appearance,
  onToggle,
  size = "sm",
  className,
}: AppearanceToggleProps) {
  const isDark = appearance === "dark";
  const label = isDark ? "Switch to light mode" : "Switch to dark mode";

  return (
    <Button
      variant="ghost"
      size={size === "lg" ? "icon-lg" : "icon"}
      aria-label={label}
      title={label}
      data-testid="appearance-toggle"
      data-appearance={appearance}
      onClick={onToggle}
      className={cn(
        "rounded-full border-0 bg-transparent p-0 hover:bg-(--icon-bg)",
        size === "lg" ? "h-12 w-12 [&_svg]:size-5" : "h-8 w-8 [&_svg]:size-4",
        className,
      )}
    >
      {isDark ? (
        <Moon aria-hidden="true" />
      ) : (
        <Sun aria-hidden="true" fill="currentColor" />
      )}
    </Button>
  );
}
