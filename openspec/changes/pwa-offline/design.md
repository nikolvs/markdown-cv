# Design

## Context

See `proposal.md` — Why. Constraints that shape the approach:

- Next.js 16 static export (`output: "export"`, `trailingSlash: true`), served
  at `/` locally and `/markdown-cv/` in production via `NEXT_PUBLIC_BASE_PATH`.
- No server runtime and no route handlers; the build output is plain files in
  `out/`.
- `next build` defaults to Turbopack, and `npm run analyze` requires Turbopack.
- Font files live in `public/fonts/*` and `lib/pdf/register-fonts.ts` already
  prefixes them with `NEXT_PUBLIC_BASE_PATH`; react-pdf fetches them lazily
  when generating a PDF. The PDF generator module (`lib/pdf/generator.ts`) is a
  dynamic import, so it is a separate emitted chunk.
- Existing spec `resume-theming` requires offering the full ATS-safe font set;
  offline disabling only affects availability, not the set.

## Goals / Non-Goals

**Goals:**

- Installable PWA with offline app shell and offline PDF generation.
- Fonts and the PDF chunk downloaded on demand, never on service worker
  install.
- Works identically at `/` and under `/markdown-cv/`.

**Non-Goals:**

- Push notifications, background sync, share targets, install prompt UI.
- A dedicated offline page — the app is a single page, navigation falls back to
  the cached entry page.
- Editing the ATS font set or theme behavior.

## Decisions

### Serwist configurator mode instead of a hand-written postbuild script

`@serwist/next` configurator mode builds the worker after Next finishes,
bundler-agnostic (works with Turbopack), and generates the precache manifest
itself: `"build": "next build && serwist build"` with `serwist.config.js` and
`app/sw.ts`.

Alternatives rejected:

- **Hand-written `scripts/generate-sw.mjs`** — personal preference is a
  maintained dependency over custom build code.
- **`@serwist/turbopack`** — requires a Next route handler, impossible with
  `output: "export"`.
- **`@serwist/next` webpack mode** — requires `next build --webpack`, which
  breaks `npm run analyze` (Turbopack-only).
- **`@ducanh2912/next-pwa`** — webpack-only, same drawback, less active.

The configurator reads `NEXT_PUBLIC_BASE_PATH` so the CI root build and the
`/markdown-cv/` deploy build each emit URLs that match their own `out/`. The
first implementation task is a spike verifying configurator mode with static
export and base path; fallback is webpack mode at the cost of `npm run analyze`.

### Manifest as a static file with relative URLs

`public/manifest.webmanifest` uses `"start_url": "."`, `"scope": "."`, and icon
paths relative to the manifest (`"icons/icon-192.png"`), so one file works at
both `/` and `/markdown-cv/` with no env substitution. `name`, `short_name`,
`display: "standalone"`, `background_color` / `theme_color` equal to the light
app background (`#ffffff`; `theme-color` meta also carries the dark value
`#09090b`). No green anywhere.

`app/layout.tsx` declares the manifest link and icon links with the same
base-path expression used by `lib/pdf/register-fonts.ts` (a small shared helper,
or the existing env pattern). `viewport.themeColor` uses media-scoped entries
for light and dark.

Icons are committed PNGs under `public/icons/` derived once from `app/icon.svg`:
192, 512, maskable 512 (artwork inside the safe zone on the blue background),
and apple-touch-icon 180. No icon-generation tooling is added.

### Precaching and runtime caching split

- **Precache at install:** the exported entry page, entry JS/CSS, manifest,
  and icons — the minimum for an offline reload to boot the workspace.
- **Exclude from precache:** the dynamically imported PDF generator chunk.
  Verify the generated manifest during the spike; if the automatic list picks
  it up, exclude it by module/chunk (Serwist `exclude` pattern or a named
  dynamic-import chunk) rather than accepting an install-time download.
- **Runtime cache (cache-first, immutable):** font files under `/fonts/*` and
  the PDF generator chunk, once requested. Versioned by the generated cache
  name; old caches removed on activate.
- Navigations that are not precached fall back to the cached entry page.

### Unified font warm-up

One page-side routine warms font files through the service worker:

- After the service worker is ready and the app is online, warm the active
  theme's font family (covers the first-visit race where the preview fetched
  the font before the worker controlled the page).
- In standalone display mode (`matchMedia("(display-mode: standalone)")`) or
  after the `appinstalled` event, warm all four ATS families.

The worker caches via `caches.open` in its own cache namespace, exposed through
a message (e.g. "cache these URLs"), so the page never writes service worker
caches directly. The routine reads font URLs from a small helper in
`lib/pdf/fonts.ts` (base-path aware) shared with `register-fonts.ts` so cache
lookups and worker requests use identical URLs.

### Offline-aware font availability

A hook in the settings UI derives, per font family: online status
(`navigator.onLine`), and whether all three files resolve with `caches.match`.
When offline and not fully cached, the Radix `Select` item is disabled with an
"available online" indicator. Recompute on `online`/`offline` events and when
the picker opens. Environments without the Cache API (tests, insecure
contexts) treat all fonts as available. The selected font value is never
invalidated; only selection of unavailable options is blocked.

### Registration

`SerwistProvider` from `@serwist/next/react` wraps the app in `app/layout.tsx`,
disabled in development, with the worker URL prefixed by the deployment base
path. No hand-written `navigator.serviceWorker.register` call.

## Risks / Trade-offs

- **[Serwist configurator output for static export unverified]** → first task
  spikes it against `out/` and `/markdown-cv/`; fallback is webpack mode
  (`next build --webpack`, losing `npm run analyze`).
- **[Lazy PDF chunk accidentally precached at install]** → inspect the emitted
  precache manifest in a test/build check and exclude the chunk if present.
- **[Fonts fetched before the worker controls the page on first visit]** →
  active-family warm-up runs after `serviceWorker.ready`, and offline
  availability reflects the Cache API, so the UI never offers an uncached font
  offline.
- **[Cache API missing or unavailable offline]** → treat fonts as available and
  let generation fail as today; no new failure mode.
- **[Reverting the feature leaves returning clients with the old worker]** →
  rollback guidance: ship a tiny self-unregistering `sw.js` or keep the worker
  path valid; a plain revert alone does not remove installed workers.
- **[iOS has no `appinstalled` event]** → standalone-mode warm-up on launch
  covers installed iOS once it starts online.

## Migration Plan

No data migration: state remains in localStorage. Deployments after the change
serve `manifest.webmanifest`, icons, and `sw.js` inside `out/`; existing users
register the worker on their next visit. Rollback per the risk note above.
