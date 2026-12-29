# Tasks

## 1. Mobile safe-area handling

- [x] 1.1 Replace `min-h-screen` with `h-dvh` and use `viewport-fit: cover` so iOS standalone exposes safe-area insets
- [x] 1.2 Apply safe-area insets to mobile top/bottom bars, main mobile content, and customize sheet

## 2. Preview loader and flash-free regeneration

- [x] 2.1 Add a thin top-edge progress indicator in `PreviewPane` while `isGenerating`
- [x] 2.2 Hide a new PDF iframe until it loads, keep previous frame geometry until the new blob arrives, and reveal with reduced-motion support

## 3. Mobile PDF download

- [x] 3.1 Use the system share sheet for PDFs on iOS/iPadOS with a blob anchor fallback, keeping blob downloads on other platforms

## 4. PWA cache reuse

- [x] 4.1 Mark hashed `_next/static/chunks/*.{js,css}` precache entries immutable so service worker install reuses the HTTP cache
- [x] 4.2 Fetch warmed font files with `cache: "force-cache"` to avoid re-downloading fonts already fetched by the preview

## 5. Verification

- [x] 5.1 Add unit tests for preview loader, geometry deferral, frame reveal, iOS download behavior, and immutable precache matching
- [x] 5.2 Run lint, format check, tests, and root/base-path builds

## 6. Mobile performance and preview sizing

- [x] 6.1 Skip PDF generation on mobile until the preview tab, customize sheet, or download preparation requests it
- [x] 6.2 Keep generating for the rest of the session after the first mobile preview request
- [x] 6.3 Cap the mobile preview frame width so one full page fits the available height
- [x] 6.4 Keep PDF generation enabled when a PDF already exists after a desktop-to-mobile resize
- [x] 6.5 Capture the mobile height cap per generated frame so browser-bar height changes do not resize the visible iframe

## 7. iOS standalone and control polish

- [x] 7.1 Keep the iOS share-sheet call synchronous, fall back to an anchor when sharing is unavailable or fails, and ignore user cancellation
- [x] 7.2 Declare `apple-mobile-web-app-capable` and default status bar style, and add a standalone-only safe-area cushion so the top and bottom bars clear the status bar and home indicator
- [x] 7.3 Disable text selection on button, switch, and select trigger labels with tests
