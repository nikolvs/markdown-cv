# Tasks

## 1. Base path and font prefix

- [x] 1.1 In `next.config.ts`, set `basePath` from `process.env.NEXT_PUBLIC_BASE_PATH ?? ""` and verify `npm run build` still succeeds and `out/index.html` references `/_next/` (root) when the variable is unset
- [x] 1.2 Prefix the font URLs in `lib/pdf/fonts.ts` with the same `process.env.NEXT_PUBLIC_BASE_PATH ?? ""` value, and verify a `NEXT_PUBLIC_BASE_PATH=/markdown-cv npm run build` emits font references under `/markdown-cv/fonts/` while a plain `npm run build` keeps `/fonts/`
- [x] 1.3 Add a case to `lib/pdf/fonts.test.ts` covering font paths with a non-empty base path, and verify `npm test` passes with the variable unset and set

## 2. GitHub Pages artifact

- [x] 2.1 Add an empty `public/.nojekyll` and verify it is copied to `out/.nojekyll` by `npm run build`
- [x] 2.2 Verify the production build artifact for `/markdown-cv` contains working directory-style URLs for the app's routes (`trailingSlash` preserved in `out/`)

## 3. Deployment workflow

- [x] 3.1 Add `.github/workflows/deploy.yml` with a `ci` job (`npm ci`, `npm test`, `npm run build` with `NEXT_PUBLIC_BASE_PATH=/markdown-cv`, `actions/upload-pages-artifact` on `out`) and a `deploy` job (`needs: ci`, `if: github.ref == 'refs/heads/main'`, `environment: github-pages`, `actions/deploy-pages`), triggered on `pull_request` and `push` to `main`, with `permissions` (`contents: read`, `pages: write`, `id-token: write`), Node 22 via `actions/setup-node`, and a `concurrency` group `pages` with `cancel-in-progress: false`
- [ ] 3.2 Verify the workflow triggers as intended: on a pull request the `ci` job runs and `deploy` is skipped; on `main` both run and the run's deploy step reports the published URL

## 4. First deployment verification

- [ ] 4.1 Verify `https://nkls.dev/markdown-cv/` returns 200 and renders the app, and that a `_next/` asset referenced by the page returns 200 (proves `.nojekyll` and the base path are right)
- [ ] 4.2 Verify PDF export from `https://nkls.dev/markdown-cv/` downloads a PDF with embedded fonts, and that the PDF still satisfies the manual ATS review checklist in `docs/ats.md`
- [ ] 4.3 Verify `https://nkls.dev/` still serves the apex user site and this deploy did not touch it

## Workflow follow-up

- Archive the change after the first deployment is verified.
- Run `openspec validate static-pages-deploy` once the change is ready to hand off.
