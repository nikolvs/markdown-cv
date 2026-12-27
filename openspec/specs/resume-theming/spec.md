# resume-theming Specification

## Purpose

Defines theme-owned appearance options for the generated resume: single-column themes, editable per-theme colorscheme tokens (paper, ink, muted, accent, rule, link) customized via color picker or hex input, and ATS-safe fonts with per-theme defaults. App-level settings such as paper size and appearance are defined by the app-shell capability.

## Requirements

### Requirement: Multiple single-column themes

The system SHALL offer at least three selectable resume themes. Every theme MUST render content in a single column, preserve Markdown source order, and differ only in typography, spacing, and non-structural decoration. Selecting a theme MUST update the preview and subsequent PDF export.

#### Scenario: Switching themes changes styling only

- **GIVEN** the user has resume content and theme A is selected
- **WHEN** the user selects theme B
- **THEN** the preview updates to theme B's styling while all text content and its order remain identical

#### Scenario: All shipped themes are single column

- **GIVEN** any theme offered by the system
- **WHEN** a resume is rendered with that theme
- **THEN** all resume content flows in one column in source order

### Requirement: Per-theme editable colorscheme

Each resume theme SHALL define default values for the colorscheme tokens (paper, ink, muted, accent, rule/divider, and link). There MUST NOT be a fixed list of preset colorschemes. Users MUST be able to edit each color token individually using a color picker or by entering a hex value directly. Changing a color token MUST restyle the resume without changing layout, content order, or typography. Colors MUST be valid `#RRGGBB` hex values, maintain readable contrast between text and paper, and MUST NEVER use green; use blue for accent or positive emphasis. Invalid hex values, green values, or edits that break required contrast MUST be rejected while keeping the previous valid color.

#### Scenario: Changing one color token updates the resume

- **GIVEN** the user has selected a theme and opened its color controls
- **WHEN** the user picks a new valid color for a token via the color picker or hex input
- **THEN** the resume preview and subsequent PDF export use the new color for that token while other colors, layout, content order, and typography remain unchanged

#### Scenario: Each color token is independently editable

- **GIVEN** the active theme's default colorscheme
- **WHEN** the user edits paper, ink, muted, accent, rule, or link individually
- **THEN** only the edited token changes and all six tokens can be customized

#### Scenario: Invalid, green, or low-contrast color edits are rejected

- **GIVEN** the user is editing a theme color
- **WHEN** they enter invalid hex, choose a green color, or choose a color that breaks required contrast with paper
- **THEN** the system rejects the value and keeps the previous valid color

#### Scenario: Theme colors never use green

- **GIVEN** any theme's default colors or user-customized colors
- **WHEN** the color values are inspected
- **THEN** no token uses a green color

#### Scenario: Switching theme resets colors to the new theme's defaults

- **GIVEN** the user customized one or more colors on theme A
- **WHEN** the user switches to theme B
- **THEN** all six color tokens reset to theme B's default values and the resume renders with them

### Requirement: ATS-safe font selection

Every resume theme SHALL offer the full app-wide set of ATS-safe, metrically standard typefaces (Arimo, Carlito, Tinos, and Gelasio) and SHALL define its own default font. Bundled open-source font files MUST be embedded in the exported PDF, and each family MUST include regular, bold, and italic variants. Users MUST NOT be able to select arbitrary, uploaded, or decorative fonts.

#### Scenario: All supported fonts are available on every theme

- **GIVEN** the user selects any resume theme
- **WHEN** the user opens the font picker
- **THEN** every bundled ATS-safe family (Arimo, Carlito, Tinos, and Gelasio) is available

#### Scenario: Font selection updates resume typography within the active theme

- **GIVEN** the font picker lists the ATS-safe families for the active theme
- **WHEN** the user selects a different family
- **THEN** the resume preview and exported PDF use that family for body text and headings

#### Scenario: Switching theme resets to the new theme's default font

- **GIVEN** the user changed the font away from theme A's default
- **WHEN** the user switches to theme B
- **THEN** the active font resets to theme B's default font and the resume renders with it

#### Scenario: No arbitrary fonts accepted

- **GIVEN** a user attempts to apply a font name outside the supported ATS-safe set
- **WHEN** the setting is applied
- **THEN** the system rejects the value and keeps a supported family active

#### Scenario: Fonts embedded in exported PDF

- **GIVEN** any supported font family is selected
- **WHEN** the user downloads the PDF
- **THEN** the exported PDF embeds the font data needed to display the text without relying on system fonts

### Requirement: Theme settings are distinct from app appearance and export settings

Theme settings (the selected theme, the active editable theme colors, and font) SHALL be owned and validated by the active theme. App appearance (light/dark) and export settings (paper size) MUST be independent of the active theme: switching themes MUST reset theme settings (colors and font) to the new theme's defaults and MUST NOT change app appearance or export paper size.

#### Scenario: Theme switch resets theme settings only

- **GIVEN** the user has customized theme colors and font on theme A and has selected Letter export paper size and dark app appearance
- **WHEN** the user switches to theme B
- **THEN** colors and font reset to theme B's defaults while Letter paper size and dark app appearance remain unchanged

### Requirement: Theme settings selection is validated

The system SHALL only accept supported theme ids, ATS-safe fonts from the bundled app-wide font set, and color values validated per token (valid `#RRGGBB` hex, no green, required readable contrast). Invalid or missing persisted theme settings MUST fall back to documented defaults — unknown theme to the first available theme with its default colors and font; invalid colorscheme token to the active theme's default for that token (and to the theme's full default colors if the resulting palette fails contrast); invalid font to the active theme's default font — without breaking the application.

#### Scenario: Corrupted persisted theme settings

- **GIVEN** local storage contains an unrecognized theme, invalid font, or invalid/unknown color value
- **WHEN** the application loads
- **THEN** the application starts with valid default theme settings for the invalid values and renders normally
