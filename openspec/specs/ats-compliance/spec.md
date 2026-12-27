# ats-compliance Specification

## Purpose

Establishes ATS compatibility as a mandatory, verifiable property of every resume theme, Markdown rendering path, and PDF export path as the product evolves.

## Requirements

### Requirement: ATS compatibility is a mandatory constraint

The system SHALL treat ATS compatibility as a mandatory requirement for all resume themes, layouts, Markdown rendering, and PDF generation. No theme or layout may be made available unless it satisfies the ATS rules defined in this capability.

#### Scenario: New theme must satisfy ATS rules

- **GIVEN** a new resume theme is proposed for inclusion
- **WHEN** the theme is reviewed
- **THEN** it is accepted only if it renders single-column content in source order with real text, selectable text, embedded fonts, and no rasterized or icon-based content

### Requirement: Real text layer and reading order

The exported PDF SHALL contain resume text as real, selectable text whose extraction order matches the Markdown source order. The system MUST NOT output resume content as images, canvas snapshots, outlined text, or icon glyph substitutes.

#### Scenario: Extracted text matches source order

- **GIVEN** a resume with a name heading, contact line, and sections in a known order
- **WHEN** text is extracted from the generated PDF in reading order
- **THEN** the extracted text contains the author's name, contact details, and each section in the same order as the Markdown source

#### Scenario: No rasterized resume content

- **GIVEN** any available theme, customized colorscheme, and font combination
- **WHEN** the generated PDF is inspected
- **THEN** resume content is present as text rather than page images

### Requirement: No layout constructs that break parsing

The system SHALL avoid layout constructs that commonly confuse ATS parsers, including multi-column resume content, absolutely positioned sidebars, layout tables, content inside page headers or footers, and text placed in decorative shapes or pseudo-elements.

#### Scenario: Single column only

- **GIVEN** any available theme
- **WHEN** the resume is rendered
- **THEN** content flows in a single vertical column with no side-by-side resume sections

#### Scenario: Contact details are body content

- **GIVEN** any resume containing contact details
- **WHEN** the resume is rendered
- **THEN** contact details appear in the document body in source order and not only in a page header or footer region

### Requirement: Fonts and text semantics are ATS-safe

Resume text SHALL use only the supported ATS-safe font families with embedded font data, standard typographic characters for bullets, and explicit typographic roles for name and section headings derived from Markdown heading levels. Decorative ligatures and glyph substitution that alter extracted text MUST NOT be applied.

#### Scenario: Bullets extract as text

- **GIVEN** a Markdown bullet list in the resume
- **WHEN** text is extracted from the PDF
- **THEN** each list item's text is present in order and preceded by a standard bullet character or list marker

#### Scenario: Heading roles derive from Markdown levels

- **GIVEN** a resume with `#`, `##`, and `###` headings
- **WHEN** the resume is rendered
- **THEN** the `#` content is styled as the primary name heading, `##` content as section headings, and `###` content as sub-section headings

### Requirement: Links remain machine-readable

Links in the resume SHALL be emitted as real PDF link annotations with their original targets for `http`, `https`, `mailto`, and `tel` links, and visible link text MUST remain present as extractable text.

#### Scenario: Email and phone links are clickable

- **GIVEN** Markdown containing links with `mailto:` and `tel:` targets
- **WHEN** the PDF is generated
- **THEN** the PDF contains clickable link annotations with those targets and the visible link text extracts as text

### Requirement: ATS rules are documented and enforced in project process

The repository SHALL document the ATS rules in project context so that every change touching resume templates, Markdown rendering, or PDF generation is evaluated against them. Automated ATS conformance tooling is a separate roadmap change and does not exempt changes from manual ATS evaluation before release.

#### Scenario: Change review considers ATS

- **GIVEN** a proposed change that adds a resume theme or modifies PDF generation
- **WHEN** the change is planned and reviewed
- **THEN** the change explicitly confirms compliance with the documented ATS rules or is rejected

### Requirement: ATS limits and roadmap acknowledgement

The system SHALL acknowledge in documentation that local ATS checks approximate vendor parsers and cannot guarantee acceptance by any specific applicant tracking system. Automated per-theme ATS conformance checks SHALL be tracked as a roadmap item rather than a prerequisite for this change.

#### Scenario: Documentation states ATS validation limits

- **GIVEN** a contributor reads the project documentation
- **WHEN** they review the ATS guidance
- **THEN** they find the documented rules, the statement of validation limits, and the roadmap note for automated conformance checks
