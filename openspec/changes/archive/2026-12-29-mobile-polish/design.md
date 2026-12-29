# Design

## Context

See `proposal.md` — Why. Constraints that shape the approach:

- The app previews the real generated PDF in an iframe so the preview matches
  the downloaded file, including selectable text and pages.
- Chrome's PDF viewer paints a solid dark backdrop while an iframe navigates to
  a new blob URL. The backdrop is internal to the viewer and cannot be restyled
  from the host page.
- The app is a static export used on phones with rounded corners, notches,
  home indicators, and Safari's dynamic bottom toolbar.
- iOS Safari opens blob PDFs in its viewer even when the anchor has `download`.

## Goals / Non-Goals

**Goals:**

- Keep the mobile chrome and controls clear of device safe areas and browser
  toolbars.
- Make preview regeneration feel responsive and stable without a dark flash.
- Offer iOS’s file share/save flow for PDFs.
- Avoid duplicate network downloads for assets already fetched by the page.

**Non-Goals:**

- Replacing the browser PDF viewer with a custom canvas renderer.
- Changing PDF layout, page dimensions, or export content.
- Changing the precache scope or runtime cache policy beyond reusing the HTTP
  cache for immutable assets.

## Decisions

### Safe areas via viewport cover and standalone padding

Remove `min-h-screen` in favor of `h-dvh`, so the app fits Safari's dynamic
viewport and bottom browser toolbar. Keep `viewport-fit: "cover"` so iOS
exposes non-zero `env(safe-area-inset-*)` values in standalone mode; otherwise
the top and bottom bars sit under the status bar and home indicator. Apply
`env(safe-area-inset-*)` padding on the mobile top/bottom bars, mobile content,
and customize sheet; in `@media (display-mode: standalone)` add a small top and
bottom cushion (`0.5rem` / `0.25rem`) so the bars clear iOS's glossy status bar
and home-indicator edges. `max-h-[90dvh]` keeps the sheet inside the dynamic
viewport.

Also declare `apple-mobile-web-app-capable` explicitly and set
`apple-mobile-web-app-status-bar-style` to `default`, because Next's
`appleWebApp.capable` only emits the `mobile-web-app-capable` tag. Button,
switch, and select trigger labels use `select-none` so tapping or dragging
controls does not select text.

### Hide the new PDF frame until it is ready

Track the currently loaded blob URL in `PreviewPane`. When the blob URL changes,
the iframe is rendered at `opacity-0` and revealed with a short delay and fade
after `load`; the page-frame background uses `paperColor`. This hides the
viewer's dark backdrop during navigation. The frame dimensions keep the
previous page size/page count until the new blob URL arrives, so changing A4 to
Letter does not resize and repaint the visible old PDF. Reduced motion keeps the
short hidden delay but drops the fade.

### Lazy mobile PDF generation

On mobile the editor is the default pane, so generating a hidden PDF wastes
the largest chunk, font downloads, and main-thread work on first load. Pass an
`enabled` flag to `usePdfGeneration`: desktop always generates; mobile waits
until the preview tab, customize sheet, or the download button requests the
preview, then keeps generating for the rest of the session. An existing PDF
blob also keeps generation enabled after resizing from desktop to mobile. The
download button prepares the preview when no PDF exists and switches to preview
so the user can save it once ready.

### Mobile page-fit preview sizing

`PreviewPane` measures the scroll container height when a new PDF arrives and,
on mobile, caps the frame width so one page fits inside the available height.
The cap is captured per generated frame so dynamic browser-toolbar height
changes do not resize the visible iframe. Multi-page documents still scroll for
the remaining pages.

### Inline progress indicator

Render a thin indeterminate bar at the top of the preview pane while
`isGenerating` is true, using the primary blue token and a reduced-motion
fallback. This gives immediate feedback during the PDF debounce/generation
window.

### Reuse HTTP cache for immutable chunks and fonts

`serwist.config.js` clears revisions with `dontCacheBustURLsMatching` for
hashed `_next/static/chunks/*.{js,css}` files, so install-time precache fetches
use the default HTTP cache mode instead of `cache: "reload"` and reuse the
copies the page already loaded. The worker's font warm-up message fetches with
`cache: "force-cache"` so fonts already fetched by the preview are pulled from
the HTTP cache before being stored in the runtime cache. Hash changes on any
content change keep old cached chunks from being reused.

### iOS share sheet with anchor fallback

Detect iOS/iPadOS and, when `navigator.canShare` accepts files, call
`navigator.share` synchronously with a PDF `File` so iOS opens its share sheet
with "Save to Files"; iOS Safari does not reliably honor anchor downloads for
blob/data PDFs. If file sharing is unavailable or fails for a reason other than
user cancellation, fall back to a blob-URL anchor download. Other platforms keep
the blob URL path.

## Risks / Trade-offs

- **[Fade timing on slow devices]** → the hidden delay is 100 ms after iframe
  `load`; if a very large PDF still paints late, increase the delay rather than
  removing the reveal gate.
- **[Classic browsers without `dvh`]** → target browsers support dynamic
  viewport units; a fallback height can be added if older Safari support is
  required.
- **[Chunk filenames stop being content-hashed]** → omitting revisions would
  serve stale chunks after a deploy. The build must keep content-based hashing
  for `_next/static/chunks/*`; the config test guards the matching rule.
