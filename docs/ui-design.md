# UI Design Guidelines

This document captures the app-chrome and resume-preview design conventions for
Markdown CV. The source of truth for shipped app-chrome visuals is the code
(`app/globals.css` tokens and the shadcn/ui components). The Penpot design file
(Desktop Frames, Mobile Frames, Component Library, Resume Themes) is where new
designs are drafted and reviewed.

New screens and visual redesigns are drafted in Penpot and reviewed before
implementation. Small fixes (spacing, contrast, copy, bug fixes) go straight to
code.

## Color policy

- **Green MUST NEVER be used anywhere in this project** — app chrome, resume
  themes, default or user-edited theme colors, documentation, or assets.
- Use **blue** instead for positive feedback, success states, accents, and
  links.
- Theme colorscheme validation rejects green tokens and enforces readable
  contrast against paper (`ink` ≥ 7:1; `muted`, `accent`, `link` ≥ 4.5:1);
  app-chrome tokens are audited against the same no-green rule.

## App chrome tokens

Light and dark chrome use semantic CSS variables defined in `app/globals.css`
(`--background`, `--foreground`, `--surface`, `--raised`, `--border`,
`--muted-foreground`, `--primary`, `--destructive`, `--canvas`, `--editor`,
`--editor-muted`, `--icon-bg`). Resume preview and PDF output never reference
these variables — app appearance is isolated from resume styling.

- **Light:** white background, zinc surfaces/borders, `#2563EB` accent.
- **Dark:** `#09090B` background, zinc surfaces, `#3B82F6` accent, light text.
- **Appearance toggle:** icon-only control (sun for light, moon for dark) with
  **no border and no background at rest**; on hover it shows an opaque
  **full-circle** background. It sits on the left of the desktop action cluster
  and in the mobile top bar.

## Component conventions

- Components are **flat and squared** (no drop shadows on chrome controls, zero
  border radius) except the icon-only appearance toggle, whose hover background
  is circular.
- **Cursor:** buttons, switches, dropdown triggers/options, and close controls
  use `cursor-pointer`.
- **Icons:** use Lucide icons (`Download`, `RotateCcw`, `SlidersHorizontal`,
  `Check`, `X`, `Sun`, `Moon`) with `Sun` filled via `fill="currentColor"`.
  Dropdown carets use a custom **filled triangle** (`CaretDownIcon`) instead of
  a V-shaped chevron.
- **Buttons:** small icons are vertically centered beside their text labels and
  the icon+label group is centered in the button. Action buttons:
  Download (primary + download icon), Restore example (secondary + restore
  icon), Confirm Restore (destructive + restore icon), Cancel (secondary + X
  icon), Mobile Customize (sliders icon + label), Mobile Download (compact
  primary).
- **Dropdowns:** the selected option shows a check icon in a reserved left
  gutter so it never overlaps the label. Desktop Theme/Font triggers show their
  field label before the value (`Theme: Classic`, `Font: Arimo`).
- **Segmented switches:** Edit/Preview and A4/Letter use the same segmented
  control pattern with a raised active rectangle that slides between options
  (200 ms ease-out). On mobile the A4/Letter switch stays compact (`168px`), not
  full width.
- **Dialogs / Alert dialogs:** Radix primitives; overlay fades, content
  fades/zooms from `scale(0.96)` to center (~180 ms ease-out). Centering is
  owned by the `.mdcv-dialog-content` transform (not duplicated with Tailwind
  translate utilities).
- **Mobile Customize sheet:** Radix Dialog bottom sheet with drag handle; header
  shows the title and a top-right **Done** action (check icon + Done). There is
  **no X close button**. Opening Customize automatically switches the mobile
  pane to **Preview** so setting changes are visible behind the sheet.
- **Tooltips/feedback:** invalid color edits show accessible `role="alert"`
  messages; focus states use a blue ring; disabled controls are visibly
  disabled and non-interactive.

## Layout & responsive shell

- **Desktop (≥ 768px):** editor left (44%) and preview right (56%).
  - Bottom toolbar (64 px): left/middle groups are **Theme settings**
    (Theme, Font, Colors popover, in that order) and **Export settings**
    (compact A4/Letter segmented switch), separated by dividers. Right-aligned
    action cluster with toolbar padding and spacing: appearance icon toggle,
    Restore example, Download (no visible group label). Action buttons and the
    toggle sit within toolbar vertical padding; actions use the full available
    control height minus padding.
- **Mobile (< 768px):** single pane.
  - Top bar: app title, “Autosaved” hint, restore-example icon button, and
    appearance icon toggle.
  - Pane: Edit or Preview; typing is isolated from the preview pane.
  - Bottom bar: Edit/Preview segmented switch, Customize button, compact
    Download button.
  - Customize sheet: **Theme settings** (Theme, Font, Colors) then **Export
    settings** (Paper size); no App settings section. Opening it switches to
    Preview.
  - Appearance toggle and toolbar/button controls remain reachable at all
    times; resizing preserves content and all settings.

## Editor & preview

- **Editor:** CodeMirror 6 with Markdown support; high-contrast syntax colors
  driven by chrome CSS variables (foreground headings/bold/inline code, primary
  blue links/URLs, `--editor-muted` markers) and no green. Muted contrast is
  `#52525B` on light and `#D4D4D8` on dark.
- **Preview:** shows the actual generated PDF via `<PDFViewer>` on the canvas
  background (`--canvas`) with a centered white page, subtle shadow, hidden
  viewer toolbar on desktop, and an “Open PDF” link on mobile. Desktop page
  width grows up to `760px` (using available space, leaving canvas margins);
  mobile page width is `366px` (12 px side margins). The browser PDF viewer’s
  own page borders are cropped from view with a slightly oversized iframe and
  reduced frame height so no dark border shows. Scroll position is preserved
  across regenerated previews, and the previous frame remains visible while a
  new PDF renders.

## Resume themes & theming

- Three single-column themes: **Classic** (Arimo default), **Modern** (Carlito
  default), and **Compact** (Arimo default), each with per-theme default colors
  and its own default font; every theme offers the full ATS-safe font set
  (Arimo, Carlito, Tinos, Gelasio).
- **Header hierarchy:** Name (`#`, largest), then the job title/headline
  (standalone bold markdown line styled via the theme `headline` role, placed
  **directly under the name before contact details**), then contact line, then
  sections.
- **Theme settings:** Theme, editable six-token colorscheme (`paper`, `ink`,
  `muted`, `accent`, `rule`, `link` — per-token color picker + hex input; no
  preset palettes), and Font. Theme switching resets colors and font to the new
  theme defaults while preserving export paper size and app appearance.
- **Export settings:** A4 (default) / Letter paper size, independent of theme
  and app appearance.
- **ATS-safe resume rendering:** single column, literal bullets, real link
  annotations, embedded fonts, no images/icons/raw HTML. See
  [docs/ats.md](ats.md).

## Motion

- Dialogs/alert dialogs: overlay fade (160 ms), content fade/zoom (180 ms
  ease-out).
- Mobile sheet: overlay fade + slide up/down (220 ms / 160 ms).
- Segmented switches: active rectangle slides via `transform` (200 ms ease-out).
- `prefers-reduced-motion: reduce` disables these animations.

## Related project documentation

- ATS compatibility rules: [docs/ats.md](ats.md)
- Roadmap: [docs/roadmap.md](roadmap.md)
