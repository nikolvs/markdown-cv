# Proposal

## Why

The PWA release exposed a few mobile rough edges: Chrome's PDF viewer flashes a
dark backdrop when a preview frame swaps or resizes, iOS Safari opens downloaded
PDFs in the viewer instead of saving them, and the mobile chrome can sit under
rounded corners, notches, or Safari's bottom toolbar.

## What Changes

- Extend into device safe areas with dynamic browser toolbars and add a small
  standalone cushion so the top bar, bottom bar, main content, and customize
  sheet stay clear of notches, rounded corners, home indicators, and the iOS
  standalone glossy status bar overlay.
- Add a thin indeterminate loader at the top of the preview pane while the PDF
  is regenerating.
- Hide a newly generated PDF iframe until it has loaded, keep the previous page
  geometry until the new blob arrives, and reveal the frame smoothly so the PDF
  viewer's dark backdrop never flashes, including on paper-size changes.
- Download PDFs on iOS Safari through the system share sheet (Save to Files)
  when Web Share files are available, with a blob-URL anchor fallback.
- Defer PDF generation on mobile until the preview is requested (preview tab,
  customize sheet, or download preparation), and scale the mobile preview so
  one full page fits the available height.
- Make button, switch, and select labels non-selectable, and declare the Apple
  standalone capability and status bar style so the top bar clears the iOS
  standalone status bar.
- Reuse the browser HTTP cache for immutable hashed `_next/static/chunks/*`
  assets during service worker precache and font warm-up, avoiding duplicate
  downloads on first mobile visits.

## Capabilities

### New Capabilities

### Modified Capabilities

- `app-shell`: mobile chrome respects safe-area insets and dynamic browser
  toolbars.
- `pdf-preview-export`: preview regeneration shows a loader and avoids dark
  viewer flashes; mobile/iOS downloads save the file directly instead of
  navigating to the PDF viewer.

## Impact

- `app/layout.tsx` viewport metadata, `app/globals.css` animations and reduced
  motion, `components/workspace.tsx` mobile bars/layout, `components/ui/sheet.tsx`
  bottom safe area, `components/preview-pane.tsx` frame loading/geometry and
  loader, `components/download-button.tsx` iOS download path.
- `serwist.config.js` and `app/sw.ts` cache reuse tuning for immutable chunk
  assets and warmed fonts.
- Tests for preview panes, workspace regeneration, download behavior, and
  the immutable precache matching rule.
