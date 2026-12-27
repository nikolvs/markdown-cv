# Proposal

## Why

The app is a client-only static export (`output: "export"`, no API routes, no
env vars, no secrets), but nothing publishes it yet: the MVP's deploy-target
task was verified only locally, and `nkls.dev/markdown-cv/` currently returns
404. The domain is already served by a GitHub Pages user site
(`nikolvs/nikolvs.github.io`) behind Cloudflare, so a project site under that
domain gives the exact target URL with the CDN/DDoS layer that already exists,
and a GitHub Actions workflow keeps the whole pipeline in version control
where tests can gate the deploy.

## What Changes

- Add a GitHub Actions workflow that runs `npm ci`, `npm test`, and
  `npm run build` on pull requests and on pushes to `main`, and publishes the
  static export to the `markdown-cv` GitHub Pages site only from `main` after
  those steps succeed.
- Serve the production build under the `/markdown-cv` base path, driven by an
  explicit `NEXT_PUBLIC_BASE_PATH` build-time variable that is empty by default
  so local dev, tests, and local builds stay at the domain root.
- Prefix the PDF font asset URLs with that same base path, since plain string
  URLs are not rewritten by Next.js the way `next/link` and `_next/` assets
  are.
- Add `.nojekyll` so GitHub Pages does not strip the `_next/` directory.
- Switch the repository's Pages source to GitHub Actions (already done in
  repository settings, not in code).

## Capabilities

### New Capabilities

- `static-deployment`: how the production build is published and under which
  URL path the app is served, including the rule that local dev and tests keep
  the root path.

### Modified Capabilities

(none — `openspec/specs/` has no capabilities yet; the completed MVP change is
not archived, so this introduces the first durable capability)

## Impact

- `next.config.ts` — base path from `NEXT_PUBLIC_BASE_PATH`.
- `lib/pdf/fonts.ts` — font URLs composed with that base path; covered by
  `lib/pdf/fonts.test.ts`.
- `public/.nojekyll` — new file.
- `.github/workflows/deploy.yml` — new CI/CD pipeline.
- No dependency changes, no runtime API changes, no changes to Markdown
  parsing, PDF layout, or ATS-relevant behavior: PDF generation still embeds
  the same fonts and produces the same output, only the URL they are fetched
  from changes.
