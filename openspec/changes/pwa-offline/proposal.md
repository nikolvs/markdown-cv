# Proposal

## Why

The deployed site scores 22 on Lighthouse's PWA checks (no web app manifest, no
service worker, no icons or theme color) and cannot be installed or used
offline. The app has no server or API dependency, so full offline use is
achievable and was already on the roadmap.

## What Changes

- Add an installable web app manifest with PNG icons (192, 512, maskable,
  apple-touch-icon) and base-path-correct metadata (`manifest` link,
  `theme-color` for light/dark, apple web app tags).
- Add a service worker (Serwist configurator mode) that precaches the app shell
  so the page loads and edits offline, and runtime-caches PDF fonts and the
  lazy PDF generator chunk on first use.
- Warm the remaining ATS font families into the cache when the app runs as an
  installed PWA (standalone display mode or after installation).
- Disable font options in the font picker while offline when their files are
  not cached, re-enabling them when back online.
- No hand-written build script: Serwist's CLI generates the service worker into
  the static export after `next build`.

## Capabilities

### New Capabilities

- `pwa`: installable app metadata and icons, offline app shell, offline PDF
  generation with runtime-cached fonts, installed-app font warm-up, and
  offline-aware font availability in the picker.

### Modified Capabilities

## Impact

- New static assets under `public/` (manifest, icons) and new `app/sw.ts`.
- `package.json` and build command: add Serwist packages and run
  `serwist build` after `next build`.
- `app/layout.tsx`: manifest, viewport/theme-color, and apple web app metadata.
- `components/settings-controls.tsx` and font settings UI: offline availability
  state for font options.
- `lib/pdf/fonts.ts` consumers gain a way to resolve font file URLs for cache
  checks.
- Deployment is unchanged: the static export already uploads everything in
  `out/`, including the generated service worker.
- Lighthouse's PWA category is removed in current Lighthouse, so the
  performance report will not grade this; verification is by manifest/config
  tests and manual offline check in a browser.
