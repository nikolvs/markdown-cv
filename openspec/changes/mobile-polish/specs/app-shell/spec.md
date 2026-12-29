# Spec Delta

## ADDED Requirements

### Requirement: Mobile safe areas and dynamic toolbars

On mobile viewports, the app shell SHALL extend into device safe areas and keep its chrome and content clear of notches, rounded corners, home indicators, and dynamic browser toolbars.

#### Scenario: Mobile chrome respects safe areas and browser toolbars

- **GIVEN** a phone viewport with rounded corners, a home indicator, or a dynamic bottom browser toolbar
- **WHEN** the application is shown in portrait or landscape
- **THEN** the top bar, bottom toolbar, main pane, and customize sheet stay inside the visible safe area, and the bottom toolbar is not obscured by the browser toolbar, home indicator, or rounded screen edges
