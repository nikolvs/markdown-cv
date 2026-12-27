export const COLORSCHEME_TOKENS = [
  "paper",
  "ink",
  "muted",
  "accent",
  "rule",
  "link",
] as const;

export type ColorToken = (typeof COLORSCHEME_TOKENS)[number];

export const COLOR_TOKEN_LABELS: Record<ColorToken, string> = {
  paper: "Paper",
  ink: "Ink",
  muted: "Muted",
  accent: "Accent",
  rule: "Rule",
  link: "Link",
};

/** The active set of six editable theme color values (not a preset list). */
export interface ThemeColorscheme {
  paper: string;
  ink: string;
  muted: string;
  accent: string;
  rule: string;
  link: string;
}

export const MIN_CONTRAST = {
  ink: 7,
  muted: 4.5,
  accent: 4.5,
  link: 4.5,
} as const;

export type ContrastToken = keyof typeof MIN_CONTRAST;

const HEX_COLOR = /^#[0-9a-fA-F]{6}$/;

export function isHexColor(value: string): boolean {
  return HEX_COLOR.test(value);
}

/** Accepts `#RRGGBB` (case-insensitive) and normalizes to uppercase. */
export function normalizeHexColor(value: string): string | null {
  const trimmed = value.trim();

  return HEX_COLOR.test(trimmed) ? trimmed.toUpperCase() : null;
}

export function hexToRgb(hex: string): [number, number, number] | null {
  if (!isHexColor(hex)) {
    return null;
  }

  return [
    parseInt(hex.slice(1, 3), 16),
    parseInt(hex.slice(3, 5), 16),
    parseInt(hex.slice(5, 7), 16),
  ];
}

function channelToLinear(value: number): number {
  const s = value / 255;

  return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
}

export function relativeLuminance(hex: string): number {
  const rgb = hexToRgb(hex);

  if (!rgb) {
    return 0;
  }

  const [r, g, b] = rgb.map(channelToLinear);

  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrastRatio(foreground: string, background: string): number {
  const l1 = relativeLuminance(foreground);
  const l2 = relativeLuminance(background);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);

  return (lighter + 0.05) / (darker + 0.05);
}

/**
 * Detects colors where the green channel dominates red and blue enough to
 * read as green. The project forbids green everywhere.
 */
export function isGreenColor(hex: string): boolean {
  const rgb = hexToRgb(hex);

  if (!rgb) {
    return false;
  }

  const [r, g, b] = rgb;
  const maxOther = Math.max(r, b);

  return g > maxOther + 12;
}

export function colorschemeContrastRatios(colorscheme: ThemeColorscheme) {
  return {
    ink: contrastRatio(colorscheme.ink, colorscheme.paper),
    muted: contrastRatio(colorscheme.muted, colorscheme.paper),
    accent: contrastRatio(colorscheme.accent, colorscheme.paper),
    link: contrastRatio(colorscheme.link, colorscheme.paper),
  };
}

export function validateColorscheme(colorscheme: ThemeColorscheme): string[] {
  const issues: string[] = [];

  for (const token of COLORSCHEME_TOKENS) {
    const value = colorscheme[token];

    if (typeof value !== "string" || !isHexColor(value)) {
      issues.push(`token ${token} is not a valid hex color`);
      continue;
    }

    if (isGreenColor(value)) {
      issues.push(`token ${token} uses forbidden green (${value})`);
    }
  }

  if (issues.length > 0) {
    return issues;
  }

  const ratios = colorschemeContrastRatios(colorscheme);

  for (const key of Object.keys(MIN_CONTRAST) as ContrastToken[]) {
    if (ratios[key] < MIN_CONTRAST[key]) {
      issues.push(
        `${key}/paper contrast ${ratios[key].toFixed(2)} is below ${MIN_CONTRAST[key]}`,
      );
    }
  }

  return issues;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/**
 * Normalizes persisted/unknown colorscheme values: each invalid token falls
 * back to the active theme's default for that token, and the theme's full
 * default palette is used if the resulting palette fails contrast.
 */
export function normalizeColorschemeTokens(
  candidate: unknown,
  defaults: ThemeColorscheme,
): ThemeColorscheme {
  const result: ThemeColorscheme = { ...defaults };

  if (isRecord(candidate)) {
    for (const token of COLORSCHEME_TOKENS) {
      const raw = candidate[token];

      if (typeof raw !== "string") {
        continue;
      }

      const normalized = normalizeHexColor(raw);

      if (!normalized || isGreenColor(normalized)) {
        continue;
      }

      result[token] = normalized;
    }
  }

  const ratios = colorschemeContrastRatios(result);

  for (const key of Object.keys(MIN_CONTRAST) as ContrastToken[]) {
    if (ratios[key] < MIN_CONTRAST[key]) {
      return { ...defaults };
    }
  }

  return result;
}
