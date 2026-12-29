# ATS Compatibility Rules

Applicant Tracking Systems (ATS) parse resumes as structured text. Every resume
theme, Markdown rendering change, and PDF export change in this repository MUST
satisfy the rules below. ATS compatibility is a hard project requirement, not a
feature toggle.

## Mandatory ATS rules

1. **Single column only**
   - Resume content flows in one vertical column in source order.
   - No multi-column resume sections, sidebars, absolutely positioned panels, or
     layout tables.
   - The shared page wrapper (`lib/pdf/page-shell.tsx`) renders a single
     `Page` with a vertical column flow.

2. **Real text layer and reading order**
   - All resume content is real, selectable PDF text whose extraction order
     matches the Markdown source order.
   - Never rasterize content with canvas snapshots, images, or outlined glyphs.
   - Headings, paragraphs, and list items are emitted in the exact order they
     appear in the parsed `ResumeModel` (`lib/resume/parse.ts`).

3. **No layout constructs that break parsing**
   - Contact details are body content rendered in source order, never placed
     only in a page header or footer.
   - Do not put resume content in page headers/footers, decorative shapes,
     pseudo-elements, or icons.

4. **ATS-safe fonts with embedded font data**
   - Only the bundled ATS-safe families are allowed: **Arimo**, **Carlito**,
     **Tinos**, and **Gelasio** (regular, bold, and italic variants in
     `public/fonts/`).
   - Fonts are registered once via `Font.register` (`lib/pdf/register-fonts.ts`) and are
     embedded in the exported PDF, with no reliance on system fonts.
   - Users cannot select arbitrary or decorative fonts.

5. **Heading semantics from Markdown levels**
   - `#` maps to the primary name heading.
   - `##` maps to section headings.
   - `###` (and deeper) maps to sub-section headings.
   - Themes may restyle these roles but must preserve the hierarchy and order.

6. **Literal bullets and list markers**
   - Unordered list items render a literal `•` character as text.
   - Ordered lists render numeric markers (`1.`, `2.`, ...) as text.
   - Markers are part of the text layer, not background images or icon glyphs.

7. **Machine-readable links**
   - Markdown links with `http`, `https`, `mailto`, and `tel` targets become
     real PDF link annotations via react-pdf `Link` with their original target.
   - Visible link text stays extractable as text.
   - Unsupported/unsafe link schemes are rendered as plain text, not clickable
     annotations.

8. **No images, icons, or raw HTML**
   - Resume themes must not import or render images, icons, or raw HTML.
   - Raw HTML embedded in Markdown is dropped by the parser.
   - Architecture guard tests (`lib/themes/registry.test.tsx`) fail if theme
     files import icons/image components, raw HTML APIs, or Markdown parsers.

## How themes must use shared primitives

- Every theme lives in `lib/themes/` and implements the declarative token
  contract (`lib/themes/types.ts`): owned colorschemes, a default colorscheme,
  owned fonts, a default font, and a `component`.
- Theme components MUST render the parsed `ResumeModel` through the shared
  primitives (`ResumeDocumentBody`) and the shared single-column page wrapper
  (`ResumePageShell`). Themes own typography, spacing, and token colors only.
- Themes receive only `{ model, tokens, font, pageSize }`. They must not parse
  Markdown or HTML themselves and must not add structural layout that changes
  reading order.
- Colorscheme tokens (`paper`, `ink`, `muted`, `accent`, `rule`, `link`) are
  validated in `lib/themes/colorschemes.ts` for readable contrast and are
  checked by unit tests.

## Limits of local validation

- Local checks (unit tests, PDF extraction spot checks, and architecture guard
  tests) approximate how vendor ATS parsers behave. They **cannot guarantee**
  acceptance by any specific applicant tracking system.
- Manual spot checks (extracting text from generated PDFs from every starter
  theme, confirming links and embedded fonts, and checking page sizes) are
  required before release.
- PDF/A compliance, DOCX export, and vendor-specific parser certification are
  out of scope for the MVP.

## Related project policies

- UI design guidelines (including color policy): [docs/ui-design.md](ui-design.md)
- Roadmap (automated ATS conformance tooling): [docs/roadmap.md](roadmap.md)
