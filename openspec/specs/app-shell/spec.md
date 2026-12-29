# app-shell Specification

## Purpose

Defines the application layout and chrome across desktop and mobile, the bottom toolbar controls, app appearance (light/dark) toggled via an icon, and the project-wide no-green color policy. Paper size is defined by the `pdf-preview-export` capability as an export setting.

## Requirements

### Requirement: Desktop split layout

On desktop viewports, the system SHALL show the Markdown editor on the left and the resume preview on the right, with a thin toolbar bar spanning the bottom of the viewport. The editor and preview MUST both be visible simultaneously on desktop.

#### Scenario: Desktop initial layout

- **GIVEN** a desktop viewport
- **WHEN** the application loads
- **THEN** the Markdown editor appears on the left, the preview appears on the right, and the toolbar appears as a thin bar along the bottom

#### Scenario: Both panes usable without navigation

- **GIVEN** a desktop viewport
- **WHEN** the user edits Markdown in the left pane
- **THEN** the right pane remains visible and updates without switching views

### Requirement: Mobile single-pane layout

On mobile viewports, the system SHALL show a single pane at a time with a control to switch between editing Markdown and previewing the resume. The bottom toolbar MUST remain reachable, and controls MUST be grouped by type — theme settings (theme, editable theme colors, font) and export settings (paper size) — accessible from a compact menu or sheet rather than crowding the toolbar. Opening the customization controls MUST automatically switch the active mobile pane to Preview so that settings changes are visible. The app appearance toggle MUST be available as an icon control in the app chrome.

#### Scenario: Mobile defaults to editor

- **GIVEN** a mobile viewport
- **WHEN** the application loads
- **THEN** the editor pane is shown with a control to switch to the preview

#### Scenario: Switching to preview on mobile

- **GIVEN** the editor pane is shown on a mobile viewport
- **WHEN** the user activates the preview option
- **THEN** the preview pane replaces the editor pane and the switch remains available to return to editing

#### Scenario: Customization controls accessible on mobile

- **GIVEN** a mobile viewport
- **WHEN** the user opens the customization controls from the bottom area
- **THEN** theme settings (theme, editable theme colors with per-token color picker/hex inputs, font) and export settings (paper size) are available in clearly separated groups in a compact sheet or menu, with no app-settings section

#### Scenario: Opening customization switches to preview

- **GIVEN** the editor pane is shown on a mobile viewport
- **WHEN** the user opens the customization controls
- **THEN** the active pane switches to Preview behind the customization sheet and remains on Preview after the sheet is closed

#### Scenario: Appearance toggle reachable on mobile

- **GIVEN** a mobile viewport
- **WHEN** the user looks at the app chrome
- **THEN** the light/dark appearance toggle is available as an icon control

### Requirement: Toolbar controls

The bottom toolbar SHALL provide access to theme settings (theme, editable theme colors, font), export settings (paper size), the app appearance icon toggle, the "Restore example" action, and the PDF download action. Theme settings, export settings, and actions MUST be presented as clearly distinct groups. Theme colors MUST be editable per token through a color picker or direct hex input. On desktop, the appearance icon toggle MUST sit immediately to the left of the Restore example button and the action cluster (toggle, Restore example, Download) MUST be right-aligned with toolbar padding and spacing between buttons; actions do not require a group label. The icon-only toggle MUST have no background at rest and show an opaque background only on hover, with the background shaped as a full circle (not rounded-square) and no border. Action buttons MUST show an icon beside their text label. On desktop these controls may be shown inline or in compact popovers, and MUST be keyboard reachable.

#### Scenario: Download available from toolbar

- **GIVEN** any viewport size
- **WHEN** the user looks at the bottom toolbar
- **THEN** the download action is reachable without opening the editor or preview menus

#### Scenario: Restore example available from toolbar

- **GIVEN** any viewport size
- **WHEN** the user opens the restore action from the toolbar
- **THEN** the confirmation prompt is presented before any content is replaced, and the confirmation copy does not mention removed app-settings sections

#### Scenario: Action buttons include icons

- **GIVEN** any action button (download, restore example, customize, confirm/cancel)
- **WHEN** the button is rendered
- **THEN** an icon appears beside the text label

#### Scenario: Export settings grouped separately from theme settings

- **GIVEN** a desktop viewport
- **WHEN** the user looks at the bottom toolbar
- **THEN** paper size appears in an export settings group distinct from the theme settings group and the actions

#### Scenario: Theme color controls available to the user

- **GIVEN** any viewport size
- **WHEN** the user opens the Theme settings controls
- **THEN** each of the six theme color tokens (paper, ink, muted, accent, rule, link) has a color picker and a hex input

### Requirement: App appearance and export settings are independent of resume theme

App appearance (light/dark chrome) and export settings (paper size) SHALL be stored and applied independently of the active resume theme. Changing the theme, editable theme colors, or font MUST NOT change app appearance or export paper size, and changing app appearance or paper size MUST NOT reset theme settings (including customized colors).

#### Scenario: Theme switch preserves appearance and paper size

- **GIVEN** the user selected Letter paper size and dark app mode
- **WHEN** the user switches resume theme
- **THEN** the paper size remains Letter and the app appearance remains dark

### Requirement: App light and dark mode

The system SHALL provide an app appearance icon toggle between light and dark mode, defaulting to light mode. The icon SHALL reflect the mode (sun for light, moon for dark). The appearance mode MUST apply only to the application chrome (editor, toolbar, panels, controls) and MUST NOT alter the resume preview, theme color values, or generated PDF. The selected mode SHALL persist across reloads.

#### Scenario: Dark mode changes chrome only

- **GIVEN** the application is in light mode with a resume preview visible
- **WHEN** the user activates the appearance icon toggle to switch to dark mode
- **THEN** the editor and toolbar use dark styling while the resume preview and generated PDF are unchanged

#### Scenario: Default is light mode

- **GIVEN** no saved appearance preference exists
- **WHEN** the application loads
- **THEN** the application chrome is in light mode and the appearance toggle shows the light-mode icon

#### Scenario: Appearance preference persists

- **GIVEN** the user selected dark mode
- **WHEN** the user reloads the application
- **THEN** the application chrome loads in dark mode

### Requirement: Responsive behavior

The system SHALL choose the desktop or mobile layout based on the viewport size and adapt when the viewport is resized or the device orientation changes. Switching layouts MUST NOT lose the current Markdown content, theme settings (including customized theme colors), or app settings.

#### Scenario: Resize between layouts preserves state

- **GIVEN** the user has edited Markdown and selected theme and export settings on desktop
- **WHEN** the viewport narrows to mobile size or widens back to desktop
- **THEN** the layout adapts and the content, theme settings, export settings, and app appearance are preserved

### Requirement: App chrome color policy

The color green MUST NEVER be used anywhere in this project, including application chrome, resume themes, default or user-edited theme colors, documentation, and assets. Positive feedback, success states, accents, and links SHALL use blue instead.

#### Scenario: Positive feedback uses blue

- **GIVEN** the application shows a positive status or accent
- **WHEN** its color is inspected
- **THEN** it uses blue or neutral tones and never green

#### Scenario: No green in theme colors

- **GIVEN** any available resume theme and its default or user-edited color values
- **WHEN** the color values are inspected
- **THEN** no green color is present

### Requirement: Mobile safe areas and dynamic toolbars

On mobile viewports, the app shell SHALL extend into device safe areas and keep its chrome and content clear of notches, rounded corners, home indicators, dynamic browser toolbars, and the iOS standalone glossy status bar overlay.

#### Scenario: Mobile chrome respects safe areas and browser toolbars

- **GIVEN** a phone viewport with rounded corners, a home indicator, or a dynamic bottom browser toolbar
- **WHEN** the application is shown in portrait or landscape
- **THEN** the top bar, bottom toolbar, main pane, and customize sheet stay inside the visible safe area, and the bottom toolbar is not obscured by the browser toolbar, home indicator, or rounded screen edges

#### Scenario: Standalone PWA top bar clears the status bar

- **GIVEN** the app is launched as an installed home-screen PWA on iOS
- **WHEN** the standalone window appears
- **THEN** the top bar sits below the status bar and keeps its controls visible instead of being covered by the glossy status bar overlay

### Requirement: Non-selectable control labels

Button, switch, and select trigger labels SHALL NOT be selectable as text.

#### Scenario: Trying to select a control label

- **GIVEN** a button, segmented switch, or select trigger is shown
- **WHEN** the user presses and drags across its label
- **THEN** the label text is not selected
