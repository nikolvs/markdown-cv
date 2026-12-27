# Proposal

## Why

People who want a clean, ATS-friendly resume currently have to choose between word processors with poor layout control and closed-source resume builders that lock themes and styles behind paywalls. A Markdown-first, browser-only resume builder gives full control of content and appearance, produces a real-text PDF that applicant tracking systems can parse, and needs no account or server.

## What Changes

- Before implementation, design the app shell and component library (desktop/mobile layouts, light/dark chrome, controls) in Penpot via its remote MCP server and review the exported frames with the user.
- Add a Next.js + TypeScript single-page app that edits resume Markdown on the left and previews the generated resume on the right (desktop), with a thin bottom toolbar.
- Add a Markdown editor preloaded with an example resume, local autosave, and a "Restore example" action that resets only the Markdown content.
- Add a single-column resume renderer built on `@react-pdf/renderer` that turns Markdown into a real PDF (selectable text, embedded fonts) used for both preview and download.
- Add a theme system (theme settings: theme, editable theme colors, font) with multiple single-column layouts drawn from a constrained set of bundled ATS-safe fonts. Each theme owns default values for the six color tokens (paper, ink, muted, accent, rule, link) and its own default font while all themes offer the full ATS-safe font set (switching themes resets colors and font to the new theme's defaults). Users can manually change each color token with a color picker or direct hex input; there is no preset colorscheme list. Colors and fonts must not be able to break ATS semantics, and green MUST NEVER be used.
- Add an app appearance setting (light/dark, light default) toggled through an icon control and kept independent of theme settings.
- Treat paper size (A4 default, Letter optional) as an export setting kept independent of theme settings and app appearance.
- Add a responsive UI: desktop split pane with bottom toolbar; mobile single pane with Edit/Preview toggle, compact bottom bar, and a Customize sheet grouped into Theme settings (including per-token color pickers/hex inputs) and Export settings. Buttons include icons beside their text labels.
- Add app chrome light/dark mode (light default) that never affects resume preview or PDF output.
- Add a project-wide color policy: the color green MUST NEVER be used anywhere in this project; use blue instead for positive feedback, accents, and links.
- Establish ATS compatibility as a mandatory project constraint for every change touching PDF generation, Markdown rendering, or resume layouts. Automated ATS conformance tooling is explicitly out of scope for this change and deferred to a roadmap change.
- Out of scope: multi-column resume layouts, YAML frontmatter/metadata, accounts, server-side rendering of PDFs, shareable links, and automated ATS validation harness.

## Capabilities

### New Capabilities

- `resume-markdown`: Markdown input, example resume, parsing into a resume model, autosave, and restoring the example.
- `resume-theming`: Single-column resume themes/layouts, editable per-theme color tokens (paper, ink, muted, accent, rule, link) customized via color picker or hex input, ATS-safe fonts, and per-theme defaults (theme settings).
- `pdf-preview-export`: In-browser PDF generation, live preview of the generated PDF, PDF download, and the export paper size setting (A4 default, Letter optional).
- `app-shell`: Responsive desktop/mobile application layout, toolbar/customize controls (including per-token color picker/hex inputs), app appearance icon toggle (light/dark) independent of theme settings, not affecting resume styling, plus the no-green color policy.
- `ats-compliance`: Cross-cutting ATS requirements that every theme, layout, Markdown rendering change, and PDF export change must satisfy.

### Modified Capabilities

None; this is the initial change for an empty project.

## Impact

- New Next.js + TypeScript codebase at the repository root; no existing code or APIs affected.
- Design phase uses Penpot through the remote MCP server (Pi-local MCP config; Penpot design file is external to the repo).
- Client-side dependencies: `@react-pdf/renderer`, CodeMirror 6 (`@codemirror/lang-markdown`), `unified`/`remark`/`remark-parse`, Tailwind CSS, shadcn/ui, bundled open-source ATS-safe font files.
- Static deployment on Vercel with no server API routes and no infrastructure cost.
- Project rules added to `openspec/config.yaml`: ATS compatibility is a hard requirement for changes affecting PDF generation or resume layouts, and green MUST NEVER be used anywhere in the project (use blue for positive feedback, accents, and links).
