"use client";

import {
  useEffect,
  useId,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
} from "react";
import { SlidersHorizontal } from "lucide-react";
import { CaretDownIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { SegmentedSwitch } from "@/components/ui/segmented-switch";
import { Select } from "@/components/ui/select";
import { useFontAvailability } from "@/hooks/use-font-availability";
import { ATS_FONT_FAMILIES, ATS_FONT_IDS } from "@/lib/pdf/fonts";
import type { PageSize, ThemeSettings } from "@/lib/state/types";
import {
  COLORSCHEME_TOKENS,
  COLOR_TOKEN_LABELS,
  isGreenColor,
  normalizeHexColor,
  type ColorToken,
  type ThemeColorscheme,
} from "@/lib/themes/colorschemes";
import { THEMES } from "@/lib/themes/registry";

export interface ColorTokenFieldProps {
  token: ColorToken;
  value: string;
  onColorChange: (token: ColorToken, value: string) => string | null;
}

export function ColorTokenField({
  token,
  value,
  onColorChange,
}: ColorTokenFieldProps) {
  const baseId = useId();
  const inputId = `${baseId}-${token}-hex`;
  const label = COLOR_TOKEN_LABELS[token];
  const [draft, setDraft] = useState(value);
  const [error, setError] = useState<string | null>(null);
  const [lastValue, setLastValue] = useState(value);
  const pickerOpenRef = useRef(false);

  // Reset the draft when the color changes from outside (theme switch, undo).
  if (lastValue !== value) {
    setLastValue(value);
    setDraft(value);
    setError(null);
  }

  // Reset the guard when the native picker closes and window focus returns.
  useEffect(() => {
    const releasePicker = () => {
      pickerOpenRef.current = false;
    };

    window.addEventListener("focus", releasePicker);

    return () => window.removeEventListener("focus", releasePicker);
  }, []);

  const releasePicker = () => {
    pickerOpenRef.current = false;
  };

  const handlePickerMouseDown = (event: ReactMouseEvent<HTMLInputElement>) => {
    if (pickerOpenRef.current) {
      event.preventDefault();
    }
  };

  const handlePickerClick = (event: ReactMouseEvent<HTMLInputElement>) => {
    if (pickerOpenRef.current) {
      event.preventDefault();

      return;
    }

    pickerOpenRef.current = true;
  };

  const handlePickerChange = (next: string) => {
    releasePicker();
    const result = onColorChange(token, next);

    setError(result);

    if (!result) {
      setDraft(next);
    }
  };

  const handleHexChange = (next: string) => {
    setDraft(next);
    const normalized = normalizeHexColor(next);

    if (!normalized) {
      // Report invalid input immediately; keep the previous valid color.
      setError(onColorChange(token, next));

      return;
    }

    const result = onColorChange(token, next);

    setError(result);
  };

  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-center gap-2">
        <label
          htmlFor={inputId}
          className="w-14 shrink-0 text-[11px] text-muted-foreground"
        >
          {label}
        </label>
        <input
          type="color"
          aria-label={`${label} color picker`}
          value={normalizeHexColor(value) ?? "#000000"}
          onMouseDown={handlePickerMouseDown}
          onClick={handlePickerClick}
          onFocus={releasePicker}
          onBlur={releasePicker}
          onChange={(event) => handlePickerChange(event.target.value)}
          className="h-8 w-9 shrink-0 cursor-pointer rounded-none border border-border bg-transparent p-0.5"
        />
        <input
          id={inputId}
          type="text"
          aria-label={`${label} hex`}
          value={draft}
          onChange={(event) => handleHexChange(event.target.value)}
          onBlur={() => {
            setDraft(value);
            setError(null);
          }}
          spellCheck={false}
          autoComplete="off"
          className="h-8 min-w-0 flex-1 rounded-none border border-border bg-background px-2 font-mono text-[11px] text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        />
      </div>
      {error ? (
        <p
          role="alert"
          className="pl-16 text-[10px] leading-snug text-destructive"
        >
          {error}
        </p>
      ) : null}
    </div>
  );
}

export interface ThemeSettingsControlsProps {
  settings: ThemeSettings;
  onThemeChange: (themeId: string) => void;
  onColorsChange: (colors: ThemeColorscheme) => string | null;
  onFontChange: (fontId: string) => void;
  layout: "desktop" | "sheet";
}

function ColorFields({
  colors,
  onColorsChange,
}: {
  colors: ThemeColorscheme;
  onColorsChange: (colors: ThemeColorscheme) => string | null;
}) {
  const [draft, setDraft] = useState(colors);
  const [paletteError, setPaletteError] = useState<string | null>(null);
  const committedRef = useRef(colors);

  useEffect(() => {
    const changed = COLORSCHEME_TOKENS.some(
      (token) => committedRef.current[token] !== colors[token],
    );

    committedRef.current = colors;

    if (!changed) {
      return;
    }

    setDraft(colors);
    setPaletteError(null);
  }, [colors]);

  const handleColorChange = (
    token: ColorToken,
    rawValue: string,
  ): string | null => {
    const normalized = normalizeHexColor(rawValue);

    if (!normalized) {
      setPaletteError(null);

      return "Enter a valid 6-digit hex color like #2563EB.";
    }

    if (isGreenColor(normalized)) {
      setPaletteError(null);

      return "Green is not allowed. Use blue or another non-green color.";
    }

    const candidate = { ...draft, [token]: normalized };

    setDraft(candidate);
    const error = onColorsChange(candidate);

    setPaletteError(error);

    return null;
  };

  return (
    <div className="flex flex-col gap-2.5">
      {COLORSCHEME_TOKENS.map((token) => (
        <ColorTokenField
          key={token}
          token={token}
          value={draft[token]}
          onColorChange={handleColorChange}
        />
      ))}
      {paletteError ? (
        <p role="alert" className="text-[10px] leading-snug text-destructive">
          {paletteError}
        </p>
      ) : null}
    </div>
  );
}

export function ThemeSettingsControls({
  settings,
  onThemeChange,
  onColorsChange,
  onFontChange,
  layout,
}: ThemeSettingsControlsProps) {
  const baseId = useId();
  const { available, refresh } = useFontAvailability();

  const themeOptions = THEMES.map((t) => ({ value: t.id, label: t.name }));
  const fontOptions = ATS_FONT_IDS.map((fontId) => ({
    value: fontId,
    label: ATS_FONT_FAMILIES[fontId].label,
    disabled: !available[fontId],
    hint: available[fontId] ? undefined : "Available online",
  }));

  if (layout === "desktop") {
    return (
      <div className="flex items-center gap-2">
        <Select
          ariaLabel="Theme"
          label="Theme"
          id={`${baseId}-theme`}
          value={settings.themeId}
          onValueChange={onThemeChange}
          options={themeOptions}
          className="w-[150px]"
        />
        <Select
          ariaLabel="Font"
          label="Font"
          id={`${baseId}-font`}
          value={settings.fontId}
          onValueChange={onFontChange}
          onOpenChange={refresh}
          options={fontOptions}
          className="w-[150px]"
        />
        <Popover>
          <PopoverTrigger asChild>
            <Button
              variant="secondary"
              data-testid="theme-colors-trigger"
              className="h-8 w-[150px] justify-between px-2.5 text-xs font-normal [&_svg]:size-3"
            >
              <span className="inline-flex items-center gap-1.5">
                <SlidersHorizontal aria-hidden="true" />
                Colors
              </span>
              <CaretDownIcon
                style={{ width: 10, height: 6 }}
                className="text-muted-foreground"
              />
            </Button>
          </PopoverTrigger>
          <PopoverContent
            data-testid="theme-colors-popover"
            className="w-66 p-3"
          >
            <div className="mb-2 text-sm font-semibold">Colors</div>
            <div className="mb-3 h-px bg-border" aria-hidden="true" />
            <ColorFields
              colors={settings.colors}
              onColorsChange={onColorsChange}
            />
          </PopoverContent>
        </Popover>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <label className="flex flex-col gap-1">
        <span className="text-[11px] text-muted-foreground">Theme</span>
        <Select
          ariaLabel="Theme"
          id={`${baseId}-theme`}
          value={settings.themeId}
          onValueChange={onThemeChange}
          options={themeOptions}
        />
      </label>
      <label className="flex flex-col gap-1">
        <span className="text-[11px] text-muted-foreground">Font</span>
        <Select
          ariaLabel="Font"
          id={`${baseId}-font`}
          value={settings.fontId}
          onValueChange={onFontChange}
          onOpenChange={refresh}
          options={fontOptions}
        />
      </label>
      <div className="flex flex-col gap-2" role="group" aria-label="Colors">
        <span className="text-[10px] font-semibold uppercase leading-none text-muted-foreground">
          Colors
        </span>
        <ColorFields colors={settings.colors} onColorsChange={onColorsChange} />
      </div>
    </div>
  );
}

export interface ExportSettingsControlProps {
  pageSize: PageSize;
  onPageSizeChange: (pageSize: PageSize) => void;
  layout: "desktop" | "sheet";
}

export function PaperSizeSwitch({
  pageSize,
  onPageSizeChange,
  className,
}: {
  pageSize: PageSize;
  onPageSizeChange: (pageSize: PageSize) => void;
  className?: string;
}) {
  return (
    <SegmentedSwitch
      ariaLabel="Paper size"
      testId="paper-size-switch"
      className={className}
      value={pageSize}
      onChange={(value) => onPageSizeChange(value)}
      options={[
        { value: "A4", label: "A4", testId: "paper-size-a4" },
        { value: "Letter", label: "Letter", testId: "paper-size-letter" },
      ]}
    />
  );
}

export function ExportSettingsControl({
  pageSize,
  onPageSizeChange,
  layout,
}: ExportSettingsControlProps) {
  if (layout === "desktop") {
    return (
      <PaperSizeSwitch
        pageSize={pageSize}
        onPageSizeChange={onPageSizeChange}
        className="w-[150px]"
      />
    );
  }

  return (
    <div className="flex flex-col gap-1">
      <span className="text-[11px] text-muted-foreground">Paper size</span>
      <PaperSizeSwitch
        pageSize={pageSize}
        onPageSizeChange={onPageSizeChange}
        className="w-42"
      />
    </div>
  );
}
