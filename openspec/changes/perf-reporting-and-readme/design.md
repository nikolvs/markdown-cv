# Design

## Context

See `proposal.md` for motivation. Constraints that shape the approach:

- The app is a static export (`output: "export"`) published to GitHub Pages by
  `.github/workflows/deploy.yml`; the same workflow runs install, lint,
  format-check, tests and build on every pull request and push to `main`.
- `pdf-preview-export` requires the preview to render the real generated PDF
  and to refresh automatically after edits, so PDF generation cannot wait for a
  user action — it starts on mount, after a debounce.
- The repository is public, the site is live at `https://nkls.dev/markdown-cv/`
  (built with `NEXT_PUBLIC_BASE_PATH=/markdown-cv`), and GitHub-hosted
  `ubuntu-latest` runners already ship Google Chrome.
- Nothing may block or fail a build; reports are read by the maintainer.

## Goals / Non-Goals

**Goals:**

- One local command that produces Lighthouse JSON + HTML reports for the built
  export.
- A report on every CI run that is visible on the run page and downloadable,
  with zero gating effect.
- A performance badge in the README that refreshes from the deployed site
  without hand edits.
- Remove the PDF stack from the initial client bundle while keeping preview
  behavior identical.

**Non-Goals:**

- No hosted dashboard, no external measurement service, no real-user
  monitoring (the app runs entirely in the browser and collects nothing).
- No performance budgets enforced as failures.
- No automated ATS tooling; unrelated to this change.
- No changes to the deployed site's runtime behavior or routes.

## Decisions

**LHCI (`@lhci/cli`) against the local static export, report-only.**
`lighthouserc.json` uses `collect.staticDistDir: "./out"`, audits only the
entry page, and declares budgets in `assert` at `warn` severity so comparisons
print but the exit code stays 0. Alternative: a hosted service (DebugBear,
Treo) — rejected: cost/account, measures deployed URL only, not needed.
Alternative: `continue-on-error` around LHCI — rejected as the only guard;
warn-level assertions are the mechanism, and the step must also never block
deploy.

**CI step inside the existing `ci` job, not a new workflow.**
After `npm run build` in `deploy.yml`: run the perf command, upload
`.lighthouseci` as a workflow artifact. No new job means no extra checkout or
build. `.lighthouseci/` is added to `.gitignore`. No step-summary script: the
HTML report in the artifact is the report, and `lhci assert` already prints
out-of-budget metrics in the log.

**Badge from `MyActionWay/lighthouse-badger-action`, triggered after deploy.**
It runs Lighthouse against the live URL and commits the badge SVGs and HTML
reports into the orphan `lighthouse` branch (`lighthouse_results/`), keeping
generated files off `main` and out of Prettier's way. The README
references via `raw.githubusercontent.com` (stable path, no content hash, so
the image updates in place). Alternatives: shields.io endpoint badge fed by a
committed JSON — rejected: the user wants the PageSpeed gauge badge and it
would mean maintaining the rendering ourselves. Trigger
`workflow_run` on the `Deploy to GitHub Pages` workflow completing successfully
on `main` (the deploy uses `actions/deploy-pages`, so `page_build` is not
emitted), plus `workflow_dispatch` with a URL input. `audit_type: desktop` —
one badge, half the runtime; switching to `both` later is a one-line input.

**Push the badge commit with the built-in `GITHUB_TOKEN`** (`permissions:
contents: write`), not a PAT. A `GITHUB_TOKEN` push does not re-trigger
workflows, which is exactly right: the badge commit touches only badges and
reports, so it should not rebuild or redeploy the site. The upstream example
uses a PAT only because it supports pushing to other repositories.

**Lazy-load the PDF generator inside the hook.**
`lib/pdf/use-pdf-generation.ts` replaces its static `./generator` import with a
dynamic import in the default generate function; the existing injectable
`generate` option and debounce/race handling are untouched. The chunk is then
requested after first paint instead of being in the initial HTML, so parse and
compile leave the critical path. Alternative: generate only on download —
rejected, breaks `pdf-preview-export`. Alternative: defer first generation to
`requestIdleCallback` — not needed unless the re-measured report still shows a
problem; kept as a follow-up rather than part of this change.

**Bundle analysis via Next's built-in analyzer.** `next build --analyze` (Next
16.5) — no `@next/bundle-analyzer` dependency.

## Risks / Trade-offs

- Lighthouse timings on shared CI runners are noisy → report-only, no gating;
  byte-weight and request counts are stable enough to compare run to run.
- LHCI's `staticDistDir` crawls every `.html` in `out/` (it audited `404.html`
  and `_not-found/index.html` in the baseline run) → scope collection to the
  entry page explicitly and verify only one URL is reported.
- The badge workflow needs `contents: write` and pushes to `main` → commits
  only under `lighthouse_results/`; if the branch is protected or the push is
  rejected, the workflow fails visibly but deployment is unaffected.
- Lighthouse-Badger runs a real audit (up to ~8 minutes for both presets) →
  set `timeout-minutes` and run desktop only.
- Lazy-loading does not reduce total bytes; fonts (~640 KB) and the pdf wasm
  still download for the preview → expected; the improvement is on the
  critical path (initial parse/compile, LCP, TBT), and the report shows
  whether it worked.
- A `LICENSE` file was out of scope when this change was written; added later
  as MIT with a blue license badge (green is off-policy).

## Measured results (task 2.2)

Local `npm run perf` on the static export, Lighthouse default (mobile)
throttling, 3 runs:

| Metric                           | Before   | After    |
| -------------------------------- | -------- | -------- |
| Performance score                | 62       | 79       |
| Largest Contentful Paint         | 6.0 s    | 3.4 s    |
| Total Blocking Time              | 644 ms   | 498 ms   |
| Cumulative Layout Shift          | 0.00     | 0.00     |
| Initial JS in `index.html` (raw) | 2,770 KB | 1,458 KB |
| Transferred bytes                | 1226 KiB | 1228 KiB |

The dynamic import alone did not move anything: `settings-controls.tsx`
reached `@react-pdf/renderer` statically through `themes/registry` →
`themes/*.tsx` and through `pdf/fonts.ts` (`Font`). Separating theme/font
metadata from the PDF-only modules is what actually removed the 1.2 MB
chunk from the initial script list; it now loads at ~513 ms (after first
paint) instead of at ~30 ms. Remaining LCP/TBT warnings come from building
the PDF preview on mount, which `pdf-preview-export` requires.

## Migration Plan

Additive: new devDependency, config, script, workflow step and badge workflow,
plus the README. Rollback is reverting the commit; the committed badge files
can be deleted with the workflow. Run the badge workflow once manually after
merging so the README badge resolves.
