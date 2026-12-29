# Tasks

## 1. Serwist setup and static-export spike

- [x] 1.1 Install `@serwist/next`, `@serwist/cli`, `serwist`, `esbuild`, `concurrently` (per Serwist configurator mode docs) and verify `npm install` succeeds
- [x] 1.2 Add `serwist.config.js` (reading `NEXT_PUBLIC_BASE_PATH`, `swSrc: "app/sw.ts"`, `swDest: "out/sw.js"`, precache config) and update `package.json` `build` to `next build && serwist build`; verify `npm run build` exits 0 and emits `out/sw.js`
- [x] 1.3 Spike-verify configurator mode with `output: "export"` and `NEXT_PUBLIC_BASE_PATH=/markdown-cv`; confirm the generated precache manifest lists entry page/shell assets with `/markdown-cv/` URLs and `out/index.html` links the worker correctly. If configurator mode cannot handle static export/base path, switch to `@serwist/next` webpack mode with `next build --webpack` and record the change in `design.md`
- [x] 1.4 Update `tsconfig.json` (`webworker` lib, `@serwist/next/typings`) and `.gitignore` (`out/sw.js`); verify `npm run lint` and `npx tsc --noEmit` pass

## 2. Manifest, icons, and metadata

- [x] 2.1 Generate committed PNG icons from `app/icon.svg` (192, 512, maskable 512 with safe-zone padding on the blue background, apple-touch 180) under `public/icons/`; verify each file exists with expected PNG dimensions
- [x] 2.2 Add `public/manifest.webmanifest` with name, short_name, standalone display, relative `start_url`/`scope`, icons, and light/dark colors (no green); verify with a unit test that asserts required fields and relative URLs
- [x] 2.3 Declare manifest link, `apple-touch-icon`, apple web app title, and light/dark `theme-color` in `app/layout.tsx`, base-path aware; verify in a test or by inspecting `out/index.html` from both root and `/markdown-cv` builds that all URLs resolve

## 3. Service worker caching

- [x] 3.1 Create `app/sw.ts` with Serwist precaching the app shell, offline navigation fallback to the cached entry page, cache-first runtime caching for `/fonts/*` and the PDF generator chunk, and cleanup of old caches on activate; verify `npm run build` emits `out/sw.js`
- [x] 3.2 Keep the lazy PDF generator chunk out of the install-time precache list and verify by checking the generated precache manifest in `out/sw.js` (entry shell assets present, PDF chunk absent, fonts absent)
- [x] 3.3 Register the worker via `SerwistProvider` in `app/layout.tsx` (disabled in development, worker URL base-path aware); verify `npm test` covers the dev-disabled path and a production build's HTML references the worker correctly

## 4. Font URLs and warm-up

- [x] 4.1 Add a base-path-aware font URL helper in `lib/pdf/fonts.ts` (listing all files for a family) and reuse it from `lib/pdf/register-fonts.ts`; verify unit tests cover root and `/markdown-cv` base paths
- [x] 4.2 Add a warm-up routine that asks the worker to cache the active font family once the worker is ready and online, and all families in standalone display mode or after `appinstalled`; verify unit tests cover active-only, standalone, `appinstalled`, and offline cases
- [x] 4.3 Add the worker-side message handler that fetches and caches requested URLs into the runtime cache; verify the handler is exercised by the build or a unit test of the message logic

## 5. Offline-aware font selector

- [x] 5.1 Add a UI hook that checks `navigator.onLine` plus `caches.match` for each font family's files, recomputing on `online`/`offline` events and picker open, treating missing Cache API as all available; verify unit tests cover online, offline-cached, offline-uncached, and no-Cache-API cases
- [x] 5.2 Disable uncached font options offline with an availability indicator in both font selectors in `components/settings-controls.tsx`; verify component tests assert disabled/enabled states and that selection is blocked, and confirm no green styling is used

## 6. Integration verification and docs

- [x] 6.1 Update `docs/development.md` to document the PWA build step, offline verification procedure, and service worker rollback note; verify documented commands run as written
- [x] 6.2 Run `npm run lint`, `npm run format:check`, `npm test`, and both `npm run build` variants; verify all pass and `out/` contains manifest, icons, and `sw.js`
- [x] 6.3 Manually verify in Chrome (production build served locally): install prompt/manifest validity, offline reload renders saved Markdown, offline PDF export works for the used font, uncached fonts disabled offline and re-enabled online, standalone launch warms all fonts
