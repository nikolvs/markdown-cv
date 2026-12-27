# static-deployment Specification

## Purpose

Publishes the app's static export to a versioned, tested URL path and keeps the
same app usable at the domain root during local development and tests.

## Requirements

### Requirement: Production site is served under a subpath

The production build SHALL be served at `https://nkls.dev/markdown-cv/`, and
the app SHALL work from that path without requiring any request to a domain
root outside it.

#### Scenario: Loading the app from the deployed subpath

- **WHEN** a visitor requests `https://nkls.dev/markdown-cv/`
- **THEN** the app loads and every script, stylesheet, and asset it requests
  resolves under `https://nkls.dev/markdown-cv/`

#### Scenario: Unprefixed root requests do not serve the app

- **WHEN** a visitor requests `https://nkls.dev/`
- **THEN** the response is the apex site, not this app

### Requirement: Font assets honor the production base path

PDF export SHALL fetch the embedded resume fonts from the same base path the
app is served from, so that PDF generation works in the deployed site.

#### Scenario: Exporting a PDF from the deployed subpath

- **WHEN** a user generates a PDF while visiting the deployed subpath site
- **THEN** every font file is requested under the base path and the generated
  PDF embeds those fonts

#### Scenario: Exporting a PDF locally

- **WHEN** a user generates a PDF from the local development server
- **THEN** font files are requested from the domain root and the generated PDF
  embeds those fonts

### Requirement: Local development and tests serve from the root

Development servers, test runs, and local production builds SHALL serve the app
at the domain root so that existing local workflows and tests are unchanged.

#### Scenario: Running the dev server

- **WHEN** a developer runs the dev server without deploy-specific build
  configuration
- **THEN** the app is served at `/` and not under a subpath

#### Scenario: Running the test suite

- **WHEN** the test suite runs
- **THEN** it does not depend on any base path being set

### Requirement: Deployment requires passing tests and lands only from main

The pipeline SHALL run install, tests, and build on every pull request, and
SHALL publish the static export only for commits on `main` that passed those
steps; a failing test SHALL prevent publishing.

#### Scenario: Pull request

- **WHEN** a pull request is opened or updated
- **THEN** install, tests, and build run, and nothing is published

#### Scenario: Push to main with failing tests

- **WHEN** a commit is pushed to `main` and the test suite fails
- **THEN** no new build is published and the previous deployment stays live

#### Scenario: Push to main with passing tests

- **WHEN** a commit is pushed to `main` and tests and build pass
- **THEN** the built static export is published and becomes the live site at
  `/markdown-cv/`

#### Scenario: Concurrent pushes to main

- **WHEN** two commits are pushed to `main` while a deployment is in progress
- **THEN** deployments are serialized so the newer commit's deployment is not
  overwritten by the older one

### Requirement: GitHub Pages must not transform published files

The published artifact SHALL be served verbatim, with directories whose names
start with an underscore preserved.

#### Scenario: Framework asset directory is served

- **WHEN** the deployed site requests a file under its underscore-prefixed
  build asset directory
- **THEN** the request returns that file and not a 404
