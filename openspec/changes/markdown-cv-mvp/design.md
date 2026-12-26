# Design

## Context

Greenfield repository (no commits, no application code). See `proposal.md` for motivation and `specs/` for behavior contracts. Hard constraints from discovery:

- Deploy target is Vercel with **no server infrastructure cost**; the app must work as a static client-side application.
- ATS compatibility is a mandatory constraint on every theme/layout/rendering change; automated conformance tooling is deferred to a roadmap change.
- Resume content is plain Markdown with no frontmatter, rendered single-column.
- Real-time HTML preview was considered and rejected in favor of a single renderer where the preview is the generated PDF.

## Goals / Non-Goals

**Goals:**

- One content pipeline and one PDF renderer shared by preview and download, so preview and export cannot diverge.
- A theme system where adding a theme is additive (one module + registry entry) and cannot break ATS ordering or text extraction.
- Fully client-side, static deployment; offline-capable after load; no backend.
- Responsive desktop and mobile shell with a persistent thin bottom toolbar pattern.
- Clear module seams so the deferred ATS conformance harness can plug into the existing PDF renderer later.
- Design the app shell, controls, and states in Penpot before implementation, with exported frames reviewed by the user as the visual reference.

**Non-Goals:**

- Server-side PDF rendering, headless Chromium, API routes, or any runtime infrastructure.
- Multi-column resume layouts, YAML frontmatter/metadata schema, accounts, cloud sync, share links.
- Automated ATS validation pipeline (roadmap; only documented rules and manual verification now).
- PDF/A compliance, DOCX export, cover letters, templating beyond themes/colors.

## Decisions

### Design-first workflow in Penpot

Before any implementation code is written, the app shell is designed in Penpot through the Penpot remote MCP server (`https://design.penpot.app/mcp/stream?userToken=...`, configured in Pi's local `~/.pi/agent/mcp-adapter.json`, never in the repo). The agent uses Penpot MCP tools (`penpot_api_info`, `high_level_overview`, `execute_code`, `export_shape`) to create pages, frames, components, and styles in a dedicated design file.

- **Scope**: app chrome only — desktop layout (editor, preview, bottom toolbar with separated Theme settings / Export settings groups and right-aligned actions with toolbar padding and spacing: appearance icon toggle immediately left of Restore example, then Download, no Actions label), mobile layout (Edit/Preview toggle, bottom bar, Customize sheet with Theme settings and Export settings groups, appearance icon toggle, larger resume preview using the available pane width), component library mapped to shadcn/ui components (flat/squared icon buttons, selects, popovers, sheet, alert dialog, editor/toolbar controls, borderless appearance icon toggle whose opaque completely circular background appears only on hover), and light/dark chrome tokens. Button icons are small and aligned with their text labels. Dropdown selects use a filled caret triangle indicator (not a V-shaped chevron) with the value text vertically aligned to the indicator. Action buttons show icons beside their text labels. Desktop and mobile both include restore-confirmation frames (light and dark). Resume PDF themes are react-pdf code and are not authored in Penpot; preview frames show a sample resume page as placeholder content. The restore-example confirmation copy must not mention removed app-settings sections.
- **Tokens → code**: Penpot color/text styles for app chrome are the source for Tailwind theme variables; names should map to semantic app tokens so design-to-code translation is traceable.
- **Approval gate**: exported frame images are presented to the user; implementation starts only after the user approves the design or requests revisions.
- **Session requirements**: Penpot MCP must be enabled under Account → Integrations → MCP Server, a design file must be open, and the user must choose `MCP → Connect` in that file's toolbar; the tab must stay awake. Remote MCP cannot import local image paths and has limited export compared to local mode.
- *Alternatives rejected*: designing only in code (no reviewable visual artifact before implementation); local Penpot MCP (requires running local server + plugin; remote is simpler for this workflow).

### Color policy: no green
Green MUST NEVER be used anywhere in this project — not in app chrome tokens, theme default colors, user-edited theme colors, documentation, or assets. Positive feedback, success states, accents, and links use blue instead. Theme default colors and all color-edit validation reject green values, and chrome tokens are audited against this rule.

### Next.js App Router with static output and client-side workspace

Use Next.js (App Router, TypeScript) with the workspace page as a client component and static export-compatible configuration. shadcn/ui + Tailwind style the app chrome only; the resume never uses Tailwind or HTML/CSS in v1.

- *Alternative*: Vite SPA. Next.js was chosen by the user; with static rendering there is no server dependency.
- *Consequence*: all resume generation must be browser-compatible; no Node-only APIs in rendering code.

### Single renderer: `@react-pdf/renderer` for preview and export

Generate the PDF bytes in-browser from React components using `@react-pdf/renderer`. Preview uses `<PDFViewer>` (in v4 this is an `<iframe>` pointing at the generated PDF blob, rendered by the browser's native PDF viewer). Download uses the same blob via an anchor with `download` and a derived filename.

- *Alternatives rejected*: `html2pdf.js` (raster PDF, violates ATS); server `/api` with headless Chromium (Vercel serverless Chromium size/cold-start fragility, infrastructure risk); HTML preview + separate react-pdf templates (two different layout engines that disagree on line/page breaks); `@react-pdf` client-side layout engine with independent pagination is not WYSIWYG.
- *Consequence*: themes are authored in react-pdf primitives (flexbox subset, no CSS grid), each theme owns default values for the six editable color tokens, and preview refresh happens after debounce rather than per keystroke.

### Markdown pipeline: `unified` / `remark-parse` → resume model

Parse Markdown with `remark-parse` into mdast, then map to a small, serializable `ResumeModel`:

```
ResumeModel = {
  title: string            // first # heading text, else fallback
  blocks: ResumeBlock[]    // ordered, source order preserved
}
ResumeBlock =
  | { type: 'name'; text: Inline[] }
  | { type: 'section'; title: Inline[]; children: ResumeBlock[] }  // ## and ###
  | { type: 'paragraph'; content: Inline[] }
  | { type: 'list'; ordered: boolean; items: Inline[][] }
Inline = text | strong | emphasis | link | code
```

- Raw HTML nodes are dropped (no `rehype-raw`). `remark-gfm` is intentionally omitted in v1 to limit surface; links are written as Markdown links.
- `#` maps to the name heading, `##` to section headings, `###` to sub-headings; themes render blocks in array order.
- *Alternative*: parse directly in theme components. Rejected because shared mapping guarantees identical reading order and inline semantics across all themes (ATS rule).

### Theme contract as declarative tokens + component

```ts
type ThemeColorscheme = {
  paper: string
  ink: string
  muted: string
  accent: string
  rule: string
  link: string
}

interface ResumeTheme {
  id: string
  name: string
  description: string
  defaultColors: ThemeColorscheme   // per-theme defaults for the six editable color tokens
  fonts: FontId[]                    // full ATS-safe font set offered by every theme
  defaultFontId: string
  component: React.FC<{
    model: ResumeModel
    tokens: ThemeColorscheme        // active (possibly user-edited) color values
    font: FontId
    pageSize: PageSize   // export setting passed through
  }>
}
```

- Shared primitives module renders blocks/inlines (bullets as literal `•` text, `<Link src=...>` for links) so themes only own typography, spacing, rules, and accent placement.
- The colorscheme is the active set of six color token values (`paper`, `ink`, `muted`, `accent`, `rule`, `link`), not a preset list. Each theme defines default values for all six roles in `defaultColors`; there are no preset colorscheme choices. Users edit any token independently using a color picker or a direct `#RRGGBB` hex input (desktop: Theme settings color editor/popover; mobile: Customize sheet). Edits are validated on change: valid six-digit hex, no green (project color policy), and contrast (`ink`/`paper` ≥ 7:1; `muted`, `accent`, `link`/`paper` ≥ 4.5:1; `rule` is decorative). Invalid, green, or low-contrast edits are rejected and the previous valid value is kept with accessible feedback. Themes read the active tokens via styles derived per render (style factory memoized on tokens/font). Switching themes resets all six colors to the new theme's defaults; persisted colors are validated per token on load, falling back to the active theme's default for each invalid token and to that theme's full default palette if the resulting palette fails contrast.
- Fonts: 4 bundled metric-compatible families (Arimo ≈ Arial, Carlito ≈ Calibri, Tinos ≈ Times New Roman, Gelasio ≈ Georgia) as `.ttf` files in `public/fonts/` or imported assets, registered once via `Font.register` with regular/bold/italic variants. Every theme offers the full app-wide `fonts` set (Arimo, Carlito, Tinos, Gelasio) and defines its own `defaultFontId`. The picker shows all four ATS-safe families with friendly names; internal type union prevents arbitrary values. Switching themes resets the active font to the new theme's default; a persisted `fontId` is validated against the app-wide ATS-safe font set on load.
- Starter themes: Classic (serif/sans, subtle rules), Modern (sans, accent section headings), Compact (tighter spacing for dense resumes). All single-column.
- Page size is an **export setting**, not a theme or app setting: `Document`/`Page` `size` prop mapped `'A4' | 'Letter'`, persisted in export settings. Theme settings are `{ themeId, colors, fontId }` (theme id, six per-token color values validated against the active theme's rules, and font), validated and reset per theme; app settings are `{ appAppearance }` only (light/dark chrome, light default), toggled by a sun/moon icon control. Because appearance is the only app setting, no separate "App settings" group is rendered in the toolbar or Customize sheet; the restore-example dialog references only theme settings staying unchanged. Action buttons render an icon beside their text label.

### PDF generation lifecycle and preview stability

A client-side generator module wraps `pdf(<Document/>).toBlob()` with debounced trigger on markdown/settings changes:

- Debounce ~300–400 ms; benchmark and tune. Maintain `{ blobUrl, blob, pageCount, status }` state.
- Keep previous blob URL alive while a new render runs; revoke old URL after swap to avoid leaks. Show skeleton only on initial render; errors render a non-blocking notice with retry on next change.
- Preview iframe reload resets scroll: capture scroll offset (or current page from the viewer scroll container) before swap and restore after load. `PDFViewer` `showToolbar` off on desktop; mobile uses the same frame with an "Open PDF" fallback link for browsers with poor iframe PDF scrolling.
- Filename: Pascal Kebab Case of the first `#` heading + `-CV.pdf` (e.g. `Jane Doe` → `Jane-Doe-CV.pdf`; words split on whitespace/punctuation, each capitalized, joined with `-`, extraneous characters removed), default `Resume-CV.pdf`. When falling back to the default filename, the download action first shows a non-blocking confirmation dialog (shadcn AlertDialog) warning that `Resume-CV.pdf` will be used; cancelling leaves content untouched and starts no download.

### State and persistence

State is partitioned into content, theme settings, export settings, and app settings, with four versioned `localStorage` keys:

- `mdcv:content:v1` → `{ markdown: string }` (written debounced).
- `mdcv:theme-settings:v1` → `{ themeId, colors, fontId }`, where `colors` holds the six color token values (`paper`, `ink`, `muted`, `accent`, `rule`, `link`). Each token is validated on load against the active theme (valid hex, no green, contrast) and falls back to the active theme's default for that token when invalid; an unknown `fontId` falls back to that theme's default font; an unknown `themeId` falls back to the first available theme and all its defaults. Changing `themeId` resets `colors` and `fontId` to the new theme's defaults.
- `mdcv:export-settings:v1` → `{ pageSize: 'A4' | 'Letter' }` (export setting, independent of theme and app appearance).
- `mdcv:app-settings:v1` → `{ appAppearance: 'light' | 'dark' }`, holding only app chrome appearance; unaffected by theme switches, theme setting changes, or export setting changes.

Validation on load: unknown IDs, invalid fonts, and invalid color tokens fall back to defaults independently per slice (invalid token → active theme's default token; if the resulting palette fails contrast → theme's full default colors). First load (no content key) seeds the example resume constant. "Restore example" sets markdown to the constant and writes the content key; it does not touch theme, export, or app settings keys.

### Responsive shell and toolbar

- Desktop (≥ `md`/768px): CSS grid/flex split — editor left (CodeMirror 6 with `@codemirror/lang-markdown`), preview right, both scroll independently; thin fixed-height toolbar across the bottom with clearly separated Theme settings (theme, per-token theme color picker/hex controls, font) and Export settings (paper size) groups on the left/middle, and a right-aligned action cluster with toolbar padding (8 px vertical) and 8 px spacing between controls: appearance icon toggle immediately left of the Restore example and Download buttons, no group label. Theme color controls are opened inline or in a popover and expose a color picker plus hex input for each of the six tokens. The icon toggle has no background at rest; its opaque background is a full circle shown only on hover. Action buttons render icons beside their text. Inline or popover controls, keyboard reachable.
- Mobile: single pane with Edit/Preview segmented control; top bar holds the appearance icon toggle; bottom bar holds mode toggle, Customize button, and Download button (icons beside labels). Opening the Customize sheet automatically switches the active pane to Preview so changes are visible behind the sheet. The Customize sheet has separated Theme settings (theme, per-token color picker/hex inputs, font) and Export settings groups only; there is no App settings group. Its header shows the title and a Done action (check icon + Done) at the top right, with no X close button, matching the Penpot design. Same state stores and components, different presentation.
- Editor memoized/isolated so typing does not rerender preview pane; preview only reacts to debounced content + settings.
- App appearance uses `class` strategy on `<html>` with a `next-themes`-style provider (or small custom provider); resume preview/PDF styles never reference app CSS variables.

### ATS enforcement in code structure

- Themes receive only `ResumeModel` and render via shared primitives; no raw Markdown/HTML pass-through, no image/icon imports allowed in `themes/` (lint/architecture guard task).
- Shared primitives encode ATS rules: single column flow, `•` bullets, real `<Link>` annotations, visible link text equal to link text, headings via `#`/`##`/`###` mapping.
- Project rule recorded in `openspec/config.yaml` context. Future conformance harness will import the same generator module with `@react-pdf/renderer`'s Node APIs, keeping tested rendering identical to production.

## Risks / Trade-offs

- [iframe preview resets scroll / flickers on each regeneration] → keep old frame until new blob ready, restore scroll offset, debounce; accept minor flicker.
- [Mobile Safari iframe PDF scrolling is limited] → mobile preview offers "Open PDF" fallback and keeps Download prominent; verify in Playwright/device testing.
- [react-pdf style subset limits theme expressiveness] → acceptable for single-column ATS resumes; ship 3 themes validating the range; document supported style properties.
- [Font metrics/rendering differences across browsers] → embed bundled `.ttf` files in the PDF rather than referencing system fonts; wait for font registration before first render.
- [Large PDFs or long resumes degrade generation time] → debounce + keep previous preview; generation stays client-side; no server limits hit.
- [ATS compatibility cannot be guaranteed locally] → documented limitation, mandatory manual per-theme check in process, roadmap change for automated extraction/order test harness.
- [shadcn/ui + Tailwind v4 setup churn] → pin versions, components live in repo, no runtime dependency on shadcn registry.
- [User-edited theme colors can break contrast or violate the no-green rule] → validate each token on edit and on load (valid hex, no green, WCAG contrast), reject invalid edits while keeping the previous color, and fall back per token/theme for corrupted persistence; tests cover defaults, custom edits, rejection, reset on theme switch, and persistence.

## Migration Plan

Greenfield: scaffold Next.js app in the repo root, add dependencies, implement modules, verify locally (including production build), deploy static to Vercel. No data migration; localStorage keys are new and versioned. Rollback is a normal revert since there is no backend or persisted server state.

## Open Questions

None blocking; debounce interval and exact starter-theme names can be tuned during implementation without changing specs or architecture.
