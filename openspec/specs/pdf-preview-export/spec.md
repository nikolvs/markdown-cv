# pdf-preview-export Specification

## Purpose

Defines how the resume is turned into a PDF in the browser, previewed as the actual generated document, and downloaded by the user.

## Requirements

### Requirement: In-browser PDF generation

The system SHALL generate the resume PDF entirely in the browser from the parsed resume content and selected settings, with no server request. The generated PDF MUST contain a real text layer and interactive links, and MUST NOT contain rasterized page images as a substitute for text.

#### Scenario: Generation without network

- **GIVEN** the application has loaded and the browser is offline
- **WHEN** the user edits content or downloads the PDF
- **THEN** the PDF is generated successfully in the browser with no network request

#### Scenario: PDF contains real text and links

- **GIVEN** resume content with headings, paragraphs, bullet lists, and links
- **WHEN** the PDF is generated
- **THEN** the PDF contains selectable text and clickable links with their original targets

### Requirement: Preview shows the generated PDF

The system SHALL display the preview by rendering the actual generated PDF document in the preview pane, so the preview matches the downloaded file. The preview MUST update automatically after Markdown content or resume settings change, after a short debounce that avoids regenerating on every keystroke.

#### Scenario: Editing content refreshes preview

- **GIVEN** the preview shows the current resume PDF
- **WHEN** the user pauses after editing Markdown
- **THEN** the preview updates to show the regenerated PDF reflecting the change

#### Scenario: Changing settings refreshes preview

- **GIVEN** the preview shows the current resume PDF
- **WHEN** the user changes theme, editable theme colors, font, or page size
- **THEN** the preview updates to reflect the new settings

#### Scenario: Preview matches downloaded file

- **GIVEN** the same content and settings are used
- **WHEN** the user compares the previewed PDF with the downloaded PDF
- **THEN** they have identical page content, layout, and page count

### Requirement: Preview stability during regeneration

While a new PDF is generating, the system SHALL keep the previous preview visible instead of blanking it. After regeneration, the preview SHOULD preserve the user's scroll position within the document.

#### Scenario: No blank frame during regeneration

- **GIVEN** a preview is already displayed
- **WHEN** the user edits Markdown and a new PDF is being generated
- **THEN** the previous preview remains visible until the new PDF is ready

#### Scenario: Scroll position preserved after update

- **GIVEN** the user has scrolled the preview to a later page
- **WHEN** the preview regenerates after an edit
- **THEN** the preview remains scrolled to a comparable position rather than jumping to the first page

### Requirement: Export paper size setting

Paper size SHALL be an export setting, not a theme or app-appearance setting, supporting A4 (210 × 297 mm) as the default and Letter (216 × 279 mm) as an option. Changing paper size MUST update the preview and the exported PDF dimensions and MUST NOT change content order, theme settings, or app appearance.

#### Scenario: Default paper size is A4

- **GIVEN** the user has not changed the export paper size
- **WHEN** the resume is previewed or downloaded
- **THEN** the document is A4 sized

#### Scenario: Switching export paper size to Letter

- **GIVEN** A4 is currently selected as the export paper size
- **WHEN** the user selects Letter in export settings
- **THEN** the preview and exported PDF use Letter page dimensions while content and theme settings remain unchanged

#### Scenario: Theme switch preserves export paper size

- **GIVEN** Letter is selected as the export paper size
- **WHEN** the user switches resume theme
- **THEN** the export paper size remains Letter

### Requirement: PDF download

The system SHALL provide a download action that saves the currently generated PDF to the user's device. The filename MUST be the top-level `#` heading converted to Pascal Kebab Case (each word capitalized, joined with `-`) plus `-CV.pdf`. The downloaded file MUST match the previewed PDF for the same content and settings.

#### Scenario: Download with derived filename

- **GIVEN** the resume has the top-level `#` heading `Jane Doe`
- **WHEN** the user activates download
- **THEN** the browser downloads the PDF as `Jane-Doe-CV.pdf`

#### Scenario: Multi-word heading converted to Pascal Kebab Case

- **GIVEN** the resume has the top-level `#` heading `maria clara oliveira santos`
- **WHEN** the user activates download
- **THEN** the browser downloads the PDF as `Maria-Clara-Oliveira-Santos-CV.pdf`

### Requirement: Default filename warning

When no usable top-level `#` heading exists, the system SHALL default the filename to `Resume-CV.pdf` and show a non-blocking confirmation warning about the default filename before starting the download.

#### Scenario: Download without a name heading

- **GIVEN** the resume has no top-level `#` heading or the heading has no usable characters
- **WHEN** the user activates download
- **THEN** the system shows a confirmation warning that the file will be named `Resume-CV.pdf` before downloading

#### Scenario: Confirming the default filename warning

- **GIVEN** the default filename warning is shown
- **WHEN** the user confirms the download
- **THEN** the browser downloads the PDF as `Resume-CV.pdf`

#### Scenario: Cancelling at the default filename warning

- **GIVEN** the default filename warning is shown
- **WHEN** the user cancels
- **THEN** no download starts and the resume content remains unchanged

#### Scenario: Download action unavailable while generating

- **GIVEN** the initial PDF is still generating
- **WHEN** the user views the download action
- **THEN** the download action indicates it is not yet available and does not save an empty or corrupt file

### Requirement: Generation errors are recoverable

If PDF generation fails for any content, the system SHALL show a non-destructive error notice while keeping the editor content intact, and MUST allow subsequent edits or setting changes to retry generation.

#### Scenario: Generation failure keeps content

- **GIVEN** PDF generation fails
- **WHEN** the error is shown
- **THEN** the Markdown editor still contains the user's content and a subsequent edit retries generation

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

### Requirement: On-demand mobile preview generation

On mobile single-pane layouts, PDF generation SHALL NOT run while the editor is the active pane and the preview has not been requested. Generation SHALL start when the preview tab or customize sheet is opened, or when the download action prepares the preview.

#### Scenario: Mobile editor load skips PDF generation

- **GIVEN** the app loads on a mobile viewport with the editor pane active
- **WHEN** the page has loaded and no preview or download was requested
- **THEN** no PDF is generated until the preview is requested

#### Scenario: Opening preview generates the PDF

- **GIVEN** the mobile editor is active and no PDF has been generated
- **WHEN** the user switches to the preview tab
- **THEN** the preview generates and displays the current resume

#### Scenario: Download prepares the preview

- **GIVEN** the mobile editor is active and no PDF has been generated
- **WHEN** the user activates download
- **THEN** the app switches to the preview pane, generates the PDF, and enables download when ready

### Requirement: Mobile preview fits a full page

On mobile viewports, the preview frame SHALL scale so one full page fits within the available preview height, while additional pages remain scrollable.

#### Scenario: Whole page visible on mobile

- **GIVEN** a mobile viewport with the preview pane visible
- **WHEN** the PDF preview is displayed
- **THEN** the first page fits fully within the visible preview height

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
