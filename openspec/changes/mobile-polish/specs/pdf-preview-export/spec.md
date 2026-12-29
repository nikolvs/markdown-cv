# Spec Delta

## ADDED Requirements

### Requirement: Preview regeneration indicator

While a new PDF is being generated, the preview pane SHALL show a thin progress indicator at its top edge. The indicator MUST use a non-green accent color and MUST disappear once the new preview is ready.

#### Scenario: Indicator appears while content regenerates

- **GIVEN** a preview is already displayed
- **WHEN** the user edits Markdown and the preview begins regenerating
- **THEN** a thin progress indicator appears at the top of the preview pane and disappears when the new PDF is shown

#### Scenario: Indicator appears for settings changes

- **GIVEN** a preview is already displayed
- **WHEN** the user changes theme, colors, font, or paper size
- **THEN** the thin progress indicator appears until the regenerated PDF is shown

### Requirement: Flash-free preview replacement

When a new PDF replaces the old one, the preview pane MUST NOT show the PDF viewer's dark loading backdrop. The new frame SHALL stay hidden until it has loaded, and the frame geometry MUST keep the previous page size until the new PDF arrives.

#### Scenario: No dark flash when the new PDF replaces the previous one

- **GIVEN** a preview is already displayed
- **WHEN** the user edits Markdown or changes paper size, and the new PDF is ready
- **THEN** the new preview appears without flashing the PDF viewer's dark backdrop

#### Scenario: Frame resizes only for the new PDF

- **GIVEN** the preview shows an A4 PDF
- **WHEN** the user selects Letter paper size before the replacement PDF is ready
- **THEN** the visible frame keeps its A4 dimensions until the new Letter PDF arrives

### Requirement: Direct mobile PDF download

On mobile platforms where a blob PDF would open in a viewer instead of downloading, including iOS Safari, the download action MUST offer the platform's file-save flow — the system share sheet with a PDF file named with the derived filename — instead of navigating to the document viewer.

#### Scenario: Saving on iOS Safari

- **GIVEN** the app is running on iOS Safari or an iOS home-screen web app with a generated PDF
- **WHEN** the user activates download
- **THEN** iOS presents the file share/save sheet for a PDF named with the derived filename instead of navigating to the PDF viewer
