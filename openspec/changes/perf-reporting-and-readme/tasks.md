# Tasks

## 1. Performance tooling

- [x] 1.1 Add `@lhci/cli` as a devDependency and `lighthouserc.json` with `collect.staticDistDir: "./out"`, collection scoped to the entry page only, and warn-level assertions so no metric can fail the run. Verify: `npx lhci collect` writes reports for one URL only and exits 0 even with warnings.
- [x] 1.2 Add npm scripts `perf` (`lhci collect && lhci assert`) and `analyze` (`next build --analyze`), and gitignore `.lighthouseci/`. Verify: `npm run perf` writes reports and exits 0 with budgets over limit and `git status` shows no untracked reports.

## 2. Fix the reported performance issue

- [x] 2.1 Dynamic-import the PDF generator inside `lib/pdf/use-pdf-generation.ts` so `@react-pdf/renderer` leaves the initial bundle, keeping the injectable `generate` option and debounce/race behavior. Verify: `npm test` passes and `out/index.html` no longer references a chunk larger than 1 MB.
- [x] 2.2 Re-run `npm run perf` on the new build and record before/after numbers (score, LCP, TBT, initial JS). Verify: LCP/TBT improve and the summary is included in the change notes.

## 3. CI reporting

- [x] 3.1 Add a non-blocking perf step to `.github/workflows/deploy.yml` after `npm run build` that runs the perf command and uploads the reports as a workflow artifact. Verify: workflow YAML is valid and the step cannot fail the job (warn-level assertions; artifact upload runs even if collection errors).
- [x] 3.2 Add the badge workflow (`.github/workflows/lighthouse-badger.yml`) using `MyActionWay/lighthouse-badger-action` with `audit_type: desktop`, triggered on successful `Deploy to GitHub Pages` runs on `main` and on `workflow_dispatch` with a URL input, committing with `GITHUB_TOKEN` (`contents: write`) and a timeout. Verify: YAML valid, first manual run commits badge + reports under `lighthouse_results/`, and the repo has no node-build artifacts in that directory.

## 4. README and docs

- [x] 4.1 Write a minimal `README.md`: what the project is, live site link, badges (CI, PageSpeed badge from the committed `lighthouse_results/` path, MIT license), two screenshots only — `screenshots/desktop-light.png` and `screenshots/mobile-light-edit.png` (light/default mode), requirements (Node.js 22 or newer), install and run steps, license section. Scripts, contributing and docs sections are left to the owner. Verify: every command and link in the README is real and resolves; no green anywhere (color policy).
- [x] 4.2 Document `npm run perf` and `npm run analyze` in `docs/development.md`, including that perf runs are report-only. Verify: `docs/development.md` lists both commands and matches the actual npm scripts.

## 5. Verification

- [x] 5.1 Run `npm run lint`, `npm run format:check`, `npm test` and `npm run build`. Verify: all pass, `out/index.html` loads a significantly smaller initial JS payload than the 2.7 MB baseline.

## Workflow follow-up

- After merging, trigger the badge workflow manually once so the README badge
  resolves, then archive this change.
