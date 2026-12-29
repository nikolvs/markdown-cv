# performance-reporting Specification

## Purpose

Make page-load performance of the static export observable on demand and on
every build, so regressions are visible without ever blocking delivery.

## Requirements

### Requirement: Local performance run

The project SHALL provide a single command that audits the built static export
and writes Lighthouse reports (JSON and HTML) locally, without requiring a
deployed site or network access beyond the local machine.

#### Scenario: Running the performance command

- **WHEN** a developer runs the performance command on a machine with Chrome
  installed
- **THEN** the static export is audited, the reports are written to a local
  output directory, and any metric over its budget is reported in the output

#### Scenario: Reports stay out of version control

- **WHEN** the performance command has run
- **THEN** the generated report files are not tracked by git

### Requirement: Continuous performance reporting does not gate delivery

Every pull request and push to `main` SHALL produce a performance report of
the built static export, and producing that report SHALL NOT fail the workflow,
block a merge, or prevent deployment, regardless of any metric falling outside
its declared budget.

#### Scenario: Metrics regress

- **WHEN** a build produces metrics worse than the declared budgets
- **THEN** the performance step completes successfully and every other CI step
  and the deployment proceed as before

#### Scenario: Report availability

- **WHEN** a CI run completes
- **THEN** the Lighthouse HTML and JSON reports are downloadable as a workflow
  artifact

#### Scenario: Only the application page is audited

- **WHEN** the performance report is produced
- **THEN** it covers the application's entry page and not generated not-found
  pages

### Requirement: Published performance badge

The README SHALL show a performance badge for the deployed site, refreshed
automatically from the live URL, and the badge SHALL be committed to the
repository rather than fetched from a measurement service.

#### Scenario: Badge refreshes after deployment

- **WHEN** the badge workflow runs after the site has been deployed
- **THEN** the committed badge and reports reflect the current deployed site and
  the README shows the updated badge without a README edit

#### Scenario: Manual refresh

- **WHEN** a maintainer triggers the badge workflow manually with the site URL
- **THEN** the badges and reports in the repository are regenerated from that
  URL

### Requirement: Bundle analysis on demand

The project SHALL provide a command that reports what makes up the client
bundles, for inspecting payload size without running Lighthouse.

#### Scenario: Inspecting the bundle

- **WHEN** a developer runs the bundle analysis command
- **THEN** a build is produced with an analysis output that breaks client
  bundle size down by module
