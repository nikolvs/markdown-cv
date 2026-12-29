# Proposal

## Why

Nothing measures page load today, and the app ships a ~2.7 MB initial JS
payload that includes the entire PDF stack (`@react-pdf/renderer` + pdfjs)
even though it is only needed to build the preview. A first Lighthouse run on
the built export scores 63 with LCP 6.0 s and TBT 600 ms, dominated by that
chunk and by preview generation on mount. The project also has no README, so
there is nowhere to show a badge, install/run steps, or contribution rules.

## What Changes

- Add Lighthouse CI as a report-only check: a local `npm run perf` that builds
  nothing extra and audits the static export, and a CI step that runs after
  `npm run build`, and uploads the
  HTML/JSON reports as a workflow artifact. Nothing blocks or fails a merge.
- Add `npm run analyze` backed by Next's built-in bundle analyzer.
- Add the Lighthouse-Badger workflow (`MyActionWay/lighthouse-badger-action`)
  to refresh a PageSpeed badge from the deployed site and commit the badge and
  reports to the repo, referenced from the README.
- Fix the performance issue the reports expose: load the PDF generator lazily
  so the `@react-pdf/renderer` chunk is fetched after first paint. The preview
  still generates automatically on mount (existing `pdf-preview-export`
  behavior is unchanged).
- Write a minimal README: project description and live link, badges (CI
  status, PageSpeed, license), install and run instructions, screenshots and
  license. Scripts, contributing and docs links are left to the owner to write
  later.
- Document the new tooling in `docs/development.md`.

## Capabilities

### New Capabilities

- `performance-reporting`: how page load is measured locally and in CI, what
  the reports contain, where they live, and the rule that measurements never
  block a build or deployment.

### Modified Capabilities

None. Lazy-loading the PDF generator keeps every existing
`pdf-preview-export` requirement intact (preview still generates and updates
automatically and matches the downloaded file).

## Impact

- New devDependency: `@lhci/cli`.
- New files: `lighthouserc.json`, `README.md`, badge workflow, committed badge
  and report directory produced by Lighthouse-Badger.
- `lib/pdf/use-pdf-generation.ts` and its tests: dynamic import of the PDF
  generator.
- `.github/workflows/deploy.yml`: non-blocking perf step plus artifact upload.
- `docs/development.md`: perf and analyze commands.
- One new secret is needed for the badge workflow so it can push to `main`
  (`LIGHTHOUSE_BADGER_TOKEN`, a fine-grained PAT with contents read/write).
