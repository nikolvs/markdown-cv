# Spec Delta

## Purpose

Makes the application installable on desktop and mobile and fully usable
offline, without adding any network dependency.

## ADDED Requirements

### Requirement: Installable web app manifest

The build SHALL publish a web app manifest declaring the app name, an icon set
with 192x192 and 512x512 icons including a maskable 512x512 icon, standalone
display, and a `start_url` and scope resolved relative to the manifest so the
installed app opens under the same base path it was served from.

#### Scenario: Manifest is served under the production base path

- **GIVEN** the production build served at `/markdown-cv/`
- **WHEN** a browser loads the entry page
- **THEN** the manifest link resolves under `/markdown-cv/`, its `start_url` and
  scope point inside `/markdown-cv/`, and every declared icon file resolves
  successfully

#### Scenario: Manifest works at the domain root

- **GIVEN** a build served at `/`
- **WHEN** a browser loads the entry page
- **THEN** the manifest link, `start_url`, scope, and icons resolve under `/`

### Requirement: App chrome metadata

The document SHALL declare the manifest link, an `apple-touch-icon` (180x180
PNG), an apple mobile web app title, and a `theme-color` matching the active
light or dark app background; theme colors MUST NOT use green.

#### Scenario: Light and dark theme colors

- **GIVEN** the loaded document
- **WHEN** the system color scheme is light or dark
- **THEN** the matching `theme-color` meta resolves to the app background color
  for that scheme, and the apple-touch-icon and manifest link resolve under the
  deployment base path

### Requirement: Offline app shell

In production builds the app SHALL register a service worker that precaches the
app shell (entry page, client scripts, styles, manifest, and icons) and serves
page navigations from that cache, so reloading the app with no network renders
the workspace and retains locally saved Markdown.

#### Scenario: Reload while offline

- **GIVEN** the app has loaded once in a production build and the network is now
  unavailable
- **WHEN** the user reloads the page
- **THEN** the workspace renders from cache with the locally saved Markdown
  intact and no network request is required

#### Scenario: Development server is not cached

- **GIVEN** the development server is running
- **WHEN** the page loads
- **THEN** no service worker registration is attempted

### Requirement: Assets are cached on first use, not on install

Install of the service worker SHALL precache only the app shell; PDF font files
and the PDF generator script SHALL be cached when first requested, and MUST NOT
be downloaded during service worker installation.

#### Scenario: First visit downloads only what is used

- **GIVEN** a first visit to the production app
- **WHEN** the service worker finishes installing and the preview has rendered
- **THEN** the app shell and the active font's files are cached, and font
  families not used by the active preview are not cached

#### Scenario: Offline PDF with previously used font

- **GIVEN** the user generated a PDF online with the active font, then lost
  network
- **WHEN** the user edits the Markdown and the preview regenerates offline
- **THEN** PDF generation completes and exports the edited resume

### Requirement: Installed app warms remaining font families

When the app runs as an installed PWA (standalone display mode), or after the
`appinstalled` event, it SHALL fetch and cache the remaining bundled ATS font
families in the background so all fonts remain selectable offline.

#### Scenario: Standalone launch warms fonts

- **GIVEN** the app is running online in standalone display mode
- **WHEN** the app has loaded
- **THEN** every bundled ATS font family's files are fetched and cached without
  blocking editing or preview

#### Scenario: Install event warms fonts

- **GIVEN** the app is open in a browser tab and online
- **WHEN** the app is installed and the `appinstalled` event fires
- **THEN** every bundled ATS font family's files are fetched and cached

### Requirement: Offline-aware font selection

While the app is offline, font options whose files are not cached SHALL be
disabled in the font selector and marked as unavailable offline; cached fonts
remain selectable, and all fonts become enabled again when the app returns
online.

#### Scenario: Uncached font disabled offline

- **GIVEN** the app is offline and a font family's files are not cached
- **WHEN** the user opens the font selector
- **THEN** that font option is disabled with an offline-unavailable indication
  and cannot be selected

#### Scenario: Cached font remains selectable offline

- **GIVEN** the app is offline and a font family's files are cached
- **WHEN** the user opens the font selector
- **THEN** that font option is enabled and selecting it generates the preview
  offline

#### Scenario: Re-enabled when back online

- **GIVEN** disabled font options while offline
- **WHEN** the app regains network connectivity
- **THEN** all font options become enabled and an uncached font is fetched when
  selected

### Requirement: Stale caches are removed on update

When a new deployment's service worker activates, it SHALL delete caches for
previous versions so outdated scripts, pages, and cached assets are not served.

#### Scenario: New deploy replaces old cache

- **GIVEN** a client controlled by an older service worker version
- **WHEN** the service worker for a new deployment activates
- **THEN** caches from the previous version are removed and subsequent loads
  use the new build's assets
