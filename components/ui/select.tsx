"use client";

import * as React from "react";
import * as SelectPrimitive from "@radix-ui/react-select";
import { Check } from "lucide-react";
import { CaretDownIcon } from "@/components/icons";
import { cn } from "@/lib/utils";

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
  /** Secondary indicator shown next to the option label. */
  hint?: string;
}

export interface SelectProps {
  value: string;
  onValueChange: (value: string) => void;
  options: SelectOption[];
  ariaLabel: string;
  /** Optional visible field label shown before the selected value in the trigger. */
  label?: string;
  id?: string;
  className?: string;
  disabled?: boolean;
  onOpenChange?: (open: boolean) => void;
}

export function Select({
  value,
  onValueChange,
  options,
  ariaLabel,
  label,
  id,
  className,
  disabled,
  onOpenChange,
}: SelectProps) {
  return (
    <SelectPrimitive.Root
      value={value}
      onValueChange={onValueChange}
      disabled={disabled}
      onOpenChange={onOpenChange}
    >
      <SelectPrimitive.Trigger
        id={id}
        aria-label={ariaLabel}
        className={cn(
          "inline-flex h-8 w-full cursor-pointer select-none items-center justify-between gap-2 rounded-none border border-border bg-raised px-2.5 text-xs text-foreground transition-colors hover:bg-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-not-allowed disabled:opacity-50",
          className,
        )}
      >
        <span className="flex min-w-0 items-center gap-1.5">
          {label ? (
            <span className="text-muted-foreground">{label}:</span>
          ) : null}
          <SelectPrimitive.Value placeholder="Select" />
        </span>
        <SelectPrimitive.Icon asChild>
          <CaretDownIcon className="h-[6px] w-[10px] shrink-0 text-muted-foreground" />
        </SelectPrimitive.Icon>
      </SelectPrimitive.Trigger>
      <SelectPrimitive.Portal>
        <SelectPrimitive.Content
          position="popper"
          sideOffset={4}
          className="z-50 min-w-(--radix-select-trigger-width) rounded-none border border-border bg-raised p-1 text-xs text-foreground shadow-none"
        >
          <SelectPrimitive.Viewport>
            {options.map((option) => (
              <SelectPrimitive.Item
                key={option.value}
                value={option.value}
                disabled={option.disabled}
                className="relative flex cursor-pointer select-none items-center rounded-none pl-7 pr-2 py-1.5 text-xs outline-none data-highlighted:bg-surface data-disabled:pointer-events-none data-disabled:opacity-50"
              >
                <SelectPrimitive.ItemIndicator className="absolute left-2 inline-flex">
                  <Check className="h-3 w-3 text-primary" aria-hidden="true" />
                </SelectPrimitive.ItemIndicator>
                <SelectPrimitive.ItemText>
                  {option.label}
                </SelectPrimitive.ItemText>
                {option.hint ? (
                  <span className="ml-auto pl-2 text-[10px] text-muted-foreground">
                    {option.hint}
                  </span>
                ) : null}
              </SelectPrimitive.Item>
            ))}
          </SelectPrimitive.Viewport>
        </SelectPrimitive.Content>
      </SelectPrimitive.Portal>
    </SelectPrimitive.Root>
  );
}
