# Markdown CV

[![CI](https://github.com/nikolvs/markdown-cv/actions/workflows/deploy.yml/badge.svg)](https://github.com/nikolvs/markdown-cv/actions/workflows/deploy.yml)
[![PageSpeed](https://raw.githubusercontent.com/nikolvs/markdown-cv/lighthouse/lighthouse_results/desktop/pagespeed.svg)](https://htmlpreview.github.io/?https://github.com/nikolvs/markdown-cv/blob/lighthouse/lighthouse_results/desktop/nkls_dev_markdown_cv_.html)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

Markdown-first, ATS-friendly resume builder that runs entirely in your browser.
Write or paste your resume in Markdown and get a real, selectable-text PDF
preview and download — no server, no account, nothing leaves your machine.

Live site: [nkls.dev/markdown-cv](https://nkls.dev/markdown-cv/)

## Screenshots

![Desktop workspace](screenshots/desktop-light.png)

| Edit                                                | Preview                                                 |
| --------------------------------------------------- | ------------------------------------------------------- |
| ![Mobile editor](screenshots/mobile-light-edit.png) | ![Mobile preview](screenshots/mobile-light-preview.png) |

## Requirements

- Node.js 22 or newer

## Getting started

```bash
git clone git@github.com:nikolvs/markdown-cv.git
cd markdown-cv
npm install
npm run dev
```

Open <http://localhost:3000>. `npm install` also installs the local git hooks
through `lefthook`.

## License

[MIT](LICENSE) © Nikolas Silva
