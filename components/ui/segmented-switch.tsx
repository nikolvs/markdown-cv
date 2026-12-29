"use client";

import { cn } from "@/lib/utils";

export interface SegmentedOption<T extends string> {
  value: T;
  label: string;
  testId?: string;
}

export interface SegmentedSwitchProps<T extends string> {
  value: T;
  onChange: (value: T) => void;
  options: SegmentedOption<T>[];
  ariaLabel: string;
  testId?: string;
  className?: string;
}

/**
 * Two-or-more option segmented switch with an animated active rectangle that
 * slides between options (used for Edit/Preview and A4/Letter).
 */
export function SegmentedSwitch<T extends string>({
  value,
  onChange,
  options,
  ariaLabel,
  testId,
  className,
}: SegmentedSwitchProps<T>) {
  const activeIndex = Math.max(
    0,
    options.findIndex((option) => option.value === value),
  );

  return (
    <div
      role="group"
      aria-label={ariaLabel}
      data-testid={testId}
      className={cn(
        "relative flex h-8 select-none items-center border border-border bg-surface p-[3px]",
        className,
      )}
    >
      <span
        aria-hidden="true"
        data-testid={testId ? `${testId}-indicator` : undefined}
        className="pointer-events-none absolute bottom-[3px] left-[3px] top-[3px] bg-raised transition-transform duration-200 ease-out motion-reduce:transition-none"
        style={{
          width: `calc((100% - 6px) / ${options.length})`,
          transform: `translateX(${activeIndex * 100}%)`,
        }}
      />
      {options.map((option) => {
        const active = option.value === value;

        return (
          <button
            key={option.value}
            type="button"
            data-testid={option.testId}
            aria-pressed={active}
            onClick={() => onChange(option.value)}
            className={cn(
              "relative z-10 h-full min-w-0 flex-1 cursor-pointer select-none text-xs font-medium transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary motion-reduce:transition-none",
              active ? "text-foreground" : "text-muted-foreground",
            )}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
