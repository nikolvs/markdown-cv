# Tasks

## 1. Mobile safe-area handling

- [x] 1.1 Add `viewportFit: "cover"` to viewport metadata and replace `min-h-screen` with `h-dvh` in the workspace shell
- [x] 1.2 Apply safe-area insets to mobile top/bottom bars, main mobile content, and customize sheet

## 2. Preview loader and flash-free regeneration

- [x] 2.1 Add a thin top-edge progress indicator in `PreviewPane` while `isGenerating`
- [x] 2.2 Hide a new PDF iframe until it loads, keep previous frame geometry until the new blob arrives, and reveal with reduced-motion support

## 3. Mobile PDF download

- [x] 3.1 Use a data URL download path on iOS/iPadOS while keeping blob downloads on other platforms

## 4. PWA cache reuse

- [x] 4.1 Mark hashed `_next/static/chunks/*.{js,css}` precache entries immutable so service worker install reuses the HTTP cache
- [x] 4.2 Fetch warmed font files with `cache: "force-cache"` to avoid re-downloading fonts already fetched by the preview

## 5. Verification

- [x] 5.1 Add unit tests for preview loader, geometry deferral, frame reveal, iOS download behavior, and immutable precache matching
- [x] 5.2 Run lint, format check, tests, and root/base-path builds

## 6. iOS standalone and control polish

- [x] 6.1 Prepare the iOS download data URL before the tap so the download click stays synchronous with user activation
- [x] 6.2 Declare `apple-mobile-web-app-capable` and default status bar style so the standalone top bar clears the status bar
- [x] 6.3 Disable text selection on button, switch, and select trigger labels with tests
