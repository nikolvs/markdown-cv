# Tasks

## 1. Design workflow documentation

- [x] 1.1 In `docs/ui-design.md`, state that the source of truth for shipped app-chrome visuals is the code (`app/globals.css` tokens and the shadcn/ui components), and that the external Penpot file is where new designs are drafted and reviewed; verify by reading the file's opening paragraphs and confirming no sentence still calls Penpot the source of truth.
- [x] 1.2 In `docs/ui-design.md`, add the workflow preference: new screens and visual redesigns are drafted in Penpot and reviewed before implementation, while small fixes (spacing, contrast, copy, bug fixes) go straight to code; verify the paragraph exists and names no mandatory gate or contributor requirement.

## 2. Screenshots of the deployed app

- [x] 2.1 In `.gitignore`, delete the `design-previews/` entry (the new directory is committed) and the stale `.vercel/` entry (nothing in this repo uses Vercel), keep `.pi/`, and reword the block header to `# local tooling (pi agent config)`; verify with `git check-ignore -v screenshots/desktop-light.png` exiting non-zero and `grep -c "vercel\|design-previews" .gitignore` printing 0.
- [x] 2.2 Capture the current app state from `https://nkls.dev/markdown-cv/` into `screenshots/`, covering desktop light and dark, the colors panel, the restore confirmation, the mobile edit/preview/customize/restore states, and the three resume themes, using the same file names as the existing previews; verify every file is a current-state capture and that no screenshot shows content that the app no longer renders.
- [x] 2.3 Delete `design-previews/` (stale Penpot exports) and confirm nothing references it; verify with `grep -rn "design-previews" . --exclude-dir=node_modules --exclude-dir=.next --exclude-dir=.git` returning no matches.
- [x] 2.4 Commit `docs/ui-design.md`, `.gitignore`, and `screenshots/` together; verify with `git ls-files screenshots | wc -l` reporting the captured count and `git ls-files design-previews` printing nothing.
