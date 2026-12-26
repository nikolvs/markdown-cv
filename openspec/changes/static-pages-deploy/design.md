# Design

## Context

See proposal.md - Why.

Current state that shapes the approach:

- `next.config.ts` already has `output: "export"`, `trailingSlash: true`, and
  `images.unoptimized`, so the build emits a plain file tree in `out/` with
  directory-style URLs.
- `nkls.dev` is a GitHub Pages *user* site (`nikolvs/nikolvs.github.io`) behind
  Cloudflare. Project sites on the same account are published under
  `/<repo>/` on that domain, and the apex custom domain already has a valid
  origin certificate, so no DNS or certificate work is part of this change.
- `nikolvs/markdown-cv` has Pages enabled with source **GitHub Actions**, so
  publishing requires an artifact produced by a workflow run.
- PDF fonts are fetched by `@react-pdf` from hardcoded root-relative strings in
  `lib/pdf/fonts.ts`; `lib/pdf/fonts.test.ts` already asserts their shape.
- Node 26 locally, Next 16 requires >= 20.9.

## Goals / Non-Goals

**Goals:**

- One build artifact, built once, published only from `main` after tests pass.
- Local dev/tests/local builds unchanged (app at `/`).
- All pipeline config in the repository, no deploy secrets.

**Non-Goals:**

- No Vercel, no hosting migration, no custom subdomain (`cv.nkls.dev`).
- No DNS/certificate changes; already handled outside this repo.
- No automated ATS conformance tooling (roadmap item) — only keep the manual
  ATS review honest: PDF output must be byte-for-byte unaffected.
- No lint/typecheck gate added beyond what exists (`npm test` only).

## Decisions

**Base path driven by an explicit `NEXT_PUBLIC_BASE_PATH` variable, defaulting
to empty.** `next.config.ts` reads `process.env.NEXT_PUBLIC_BASE_PATH ?? ""`
for `basePath`. Alternatives rejected: keying off `NODE_ENV === "production"`
(`next build` sets it, so local production builds would silently require the
subpath and a build that forgets the flag would publish a broken site), and
hardcoding `/markdown-cv` (breaks dev/test URLs). Using a `NEXT_PUBLIC_` name
means Next inlines the same value into the client bundle, so `fonts.ts` reads
it without a second config path; the workflow sets it in exactly one place.

**Font URLs get the same prefix in `lib/pdf/fonts.ts`.** `basePath` rewrites
`next/link`, `next/image`, and `_next/` assets, but not arbitrary string URLs.
The font map keeps its current structure and prefixes each path once.

**Single workflow, two jobs.** `ci` runs `npm ci` → `npm test` → `npm run
build` (base path set for the build step only) and uploads `out/` with
`actions/upload-pages-artifact`; `deploy` has `needs: ci`, `if: github.ref ==
'ref/heads/main'`, `environment: github-pages`, and calls `actions/deploy-pages`.
Alternative rejected: one job with conditional deploy steps — the split keeps
`pages: write` / `id-token: write` scoped to a job that only runs on `main`, and
gives the deploy its own entry in the run UI. `concurrency: { group: pages,
cancel-in-progress: false }` serializes publishes so an older run cannot
overwrite a newer one. Triggers: `pull_request` and `push` to `main`; no
`workflow_dispatch` (Pages' own "re-run jobs" covers redeploying).

**Pin Node 22 LTS in the workflow** rather than reading a version file: it
satisfies Next 16's engines and avoids a mismatch with the local v26 toolchain
being published as a build environment.

**`.nojekyll` as an empty file in `public/`.** Without it Pages runs Jekyll,
which strips `_next/`.

## Risks / Trade-offs

- [Base path is baked into the build; a deploy built without the variable
  publishes a site whose `_next/` and fonts 404] → the variable is set in the
  workflow only, plus a task to assert `out/index.html` references
  `/markdown-cv/_next/` before the first publish.
- [Underscore-prefixed assets vanish if `.nojekyll` is missing] → covered by a
  task and verifiable with a request to a `_next/` asset after deploy.
- [Deploying a project site does not touch the apex site] → low risk, but the
  first deploy should confirm `https://nkls.dev/` still serves the user site.
- [No test yet asserts that font URLs follow the base path] → add one case to
  `lib/pdf/fonts.test.ts` rather than relying on manual checking.

## Migration Plan

1. Land the config, font prefix, `.nojekyll`, and workflow on `main`.
2. First workflow run publishes the site; verify
   `https://nkls.dev/markdown-cv/` loads, a `_next/` asset 200s, and PDF export
   works from the deployed URL.
3. Rollback: revert the commit and let the pipeline republish, or re-run the
   previous successful workflow run's deploy job. Nothing is stateful, so no
   data migration or cleanup exists.
