# Spec Delta

## ADDED Requirements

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
