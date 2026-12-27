# resume-markdown Specification

## Purpose

Defines how users author resume content in plain Markdown, how that Markdown becomes structured resume content for rendering, and how resume text is persisted and restored in the browser.

## Requirements

### Requirement: Plain Markdown resume input

The system SHALL accept resume content as plain Markdown with no required frontmatter, metadata block, or custom syntax. Authors decide how to arrange names, contact details, and sections using standard Markdown only. The system MUST NOT require or interpret YAML frontmatter.

#### Scenario: Author uses arbitrary standard Markdown

- **GIVEN** the user enters standard Markdown such as headings, paragraphs, bold/italic text, links, and bullet or numbered lists
- **WHEN** the content is rendered
- **THEN** all entered content is rendered in source order with no metadata block required

#### Scenario: Frontmatter-like text is treated as content

- **GIVEN** the user begins the document with `---` lines
- **WHEN** the content is rendered
- **THEN** the system does not extract metadata from those lines and treats them as ordinary Markdown content

### Requirement: Example resume preloaded

On first load, when no saved resume content exists, the editor SHALL contain an example resume demonstrating a recommended single-column structure (name heading, contact line, and `##` sections). The example MUST be valid plain Markdown.

#### Scenario: First visit shows example resume

- **GIVEN** the browser has no saved resume content
- **WHEN** the user opens the application
- **THEN** the Markdown editor contains the example resume and the preview reflects it

### Requirement: Local autosave

The system SHALL automatically persist the user's Markdown content in the browser's local storage so it is restored on subsequent visits. Persistence MUST be local to the browser and MUST NOT require an account or network request.

#### Scenario: Content survives reload

- **GIVEN** the user has edited the Markdown content
- **WHEN** the user reloads the application
- **THEN** the editor contains the user's edited content instead of the example

#### Scenario: Settings are persisted independently

- **GIVEN** the user has stored Markdown content and selected resume settings
- **WHEN** the user reloads the application
- **THEN** both the stored content and the selected settings are restored

### Requirement: Restore example action

The system SHALL provide a "Restore example" action that replaces the current Markdown content with the example resume. Restoring MUST NOT change the user's selected theme, customized theme colors, font, paper size, or app appearance settings, and MUST replace content only after explicit user confirmation.

#### Scenario: Restore example resets content only

- **GIVEN** the user has modified the Markdown and changed the theme and font
- **WHEN** the user confirms "Restore example"
- **THEN** the editor contains the example resume while the selected theme, customized theme colors, font, paper size, and app appearance remain unchanged

#### Scenario: Restore example waits for confirmation

- **GIVEN** a "Restore example" confirmation is presented
- **WHEN** the user cancels the confirmation
- **THEN** the current Markdown content is unchanged

### Requirement: Markdown parsing into resume content

The system SHALL parse Markdown into ordered resume content preserving source order, headings, paragraphs, inline emphasis, links, and list items. Links with `http`, `https`, `mailto`, and `tel` targets MUST remain links with their original targets. Raw HTML embedded in Markdown MUST NOT be rendered.

#### Scenario: Source order preserved

- **GIVEN** Markdown containing an `#` heading, a contact paragraph, and multiple `##` sections each with paragraphs and lists
- **WHEN** the content is parsed
- **THEN** headings and their content appear in the same order as in the source

#### Scenario: Links and inline styles preserved

- **GIVEN** Markdown containing bold text, italic text, an `https` link, an email address link, and a phone number link
- **WHEN** the content is rendered
- **THEN** the emphasis is styled and each link is clickable with its original target

#### Scenario: Raw HTML is not rendered

- **GIVEN** Markdown containing an inline HTML element such as `<script>` or `<img>`
- **WHEN** the content is rendered
- **THEN** no HTML element from the Markdown source is executed or rendered as an element

### Requirement: Empty and invalid input handling

The system SHALL render a valid empty document when content is empty or consists only of whitespace, and MUST NOT crash or show a blank error state on malformed Markdown.

#### Scenario: Editor cleared to empty

- **GIVEN** the user deletes all Markdown content
- **WHEN** the preview updates
- **THEN** the system renders a valid empty page without errors

#### Scenario: Malformed Markdown renders safely

- **GIVEN** the user enters unclosed emphasis markers or malformed lists
- **WHEN** the content is parsed
- **THEN** the system renders available content without throwing an application error
