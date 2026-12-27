# Proposal

## Why

`docs/ui-design.md` claims the Penpot design file is the source of truth for
app-chrome visuals, while the same file defines the real CSS tokens the app
ships with. In fact the code is what ships, and the only visual record of it —
`design-previews/` — is gitignored, so the repo has no visual history at all
and no stated rule about when a design needs a Penpot review.

## What Changes

- Clarify in `docs/ui-design.md` that the shipped source of truth for app
  chrome is the code (`app/globals.css` tokens and the shadcn/ui components),
  and that the external Penpot file is where new designs are drafted and
  reviewed.
- State the design workflow preference: new screens and visual redesigns are
  drafted in Penpot and reviewed before implementation; small fixes (spacing,
  contrast, copy, bug fixes) go straight to code. No mandatory gate for
  contributors, since the Penpot file lives in a private team.
- Replace the gitignored `design-previews/` directory (stale Penpot exports)
  with a committed top-level `screenshots/` directory holding screenshots of
  the deployed app, so the visual record reflects the shipped product.
- Do not version the `.penpot` file, mirror the design file in the repo, or add
  a design skill or agent rule.
- Capture screenshots manually or with the agent's browser at milestones; no
  screenshot script or new dev dependency in this change.

## Capabilities

### New Capabilities

### Modified Capabilities

## Impact

- `docs/ui-design.md` (source-of-truth sentence and design workflow paragraph)
- `.gitignore` (stop ignoring the visual record directory)
- `screenshots/` (new committed directory) replacing `design-previews/`
- No app code, dependencies, build output, or PDF/resume/ATS behavior changes
