# Development Workflow

Conventions and tooling for working on Markdown CV. These are enforced locally
by git hooks (`lefthook`) and in CI (`.github/workflows/deploy.yml`).

## Tooling

- `npm run format` / `npm run format:check` — Prettier formats TypeScript, CSS,
  JSON, YAML and Markdown.
- `npm run lint` — ESLint: `eslint-config-next` (core-web-vitals + TypeScript),
  type-aware rules, Tailwind canonical-class rules, kebab-case filename rule.
- `npm test` — Vitest.
- `npm run perf` — Lighthouse CI (`@lhci/cli`) against the built `out/` export;
  report-only, see below.
- `npm run analyze` — `next build --analyze` bundle breakdown.
- `lefthook` installs the git hooks on `npm install` (the `prepare` script).

`npm install` runs `lefthook install`, which writes the git hooks into
`.git/hooks`. Hooks are a convenience; CI is the gate that cannot be skipped.

## TypeScript version

TypeScript is pinned to `6.x` on purpose: `eslint-config-next` depends on
`typescript-eslint`, which rejects and cannot parse with the TypeScript 7 API
(`typescript-eslint does not support TS 7.0`). Bump back to 7 once
typescript-eslint supports it — no config change will be needed.

## Lint suppressions

Lint must stay clean — no warnings. Two suppressions exist, both intentional:

- `react-hooks/set-state-in-effect` in `hooks/use-workspace-state.ts`:
  reading `localStorage` during render would desync the static export's
  prerendered HTML from the first client render, so hydration deliberately
  happens in an effect.
- `react-hooks/exhaustive-deps` in `components/markdown-editor.tsx`: the
  CodeMirror editor is created once; later prop changes are synced by the
  effect below it.

If you need another suppression, fix the code instead — if a suppression is
truly unavoidable, keep it scoped and state why in a comment.

## Formatting

Prettier owns all whitespace. `proseWrap` is `preserve`, so hand-wrapped prose
in `docs/*.md` is left alone — but blank lines, list markers, table padding and
trailing newlines are normalized. Never hand-edit Markdown spacing; run
`npm run format`.

Ignored by Prettier (`.prettierignore`): `openspec/changes/archive/` (frozen
history — archived changes are moved there verbatim), `package-lock.json`,
`public/fonts/`. Specs and active changes _are_ formatted, so Prettier's blank
line after every Markdown heading is the house pattern there too.

The Next.js agent blocks in `AGENTS.md` are owned byte-for-byte by `next dev`
(`node_modules/next/dist/server/lib/generate-agent-files.js`) and are wrapped in
`<!-- prettier-ignore-start/end -->` so the formatter does not fight it.

## File naming

- Source files: **kebab-case** — `markdown-editor.tsx`,
  `use-workspace-state.ts`, `lib/pdf/fonts.ts`.
- Exports inside them: React components are **PascalCase**; hooks are
  `useCamelCase`.
- Filenames are checked at lint time, so a bad name fails the pre-commit hook
  and CI with a rename suggestion.
- Tests sit next to the file they cover: `foo.ts` + `foo.test.ts`.
- Next.js App Router reserved filenames (`page.tsx`, `layout.tsx`) are already
  kebab-case and unaffected.

## Blank lines and braces

`curly: ["error", "all"]` requires braces on every `if`/loop/`else` body.

`padding-line-between-statements` requires a blank line:

- before `return` and before `if`, `for`, `while`, `switch` and `try`
- after a block (`if`/loop body ends, then air)
- after a run of declarations — consecutive `const`/`let`/`var` stay together,
  then the block after them gets air

Consecutive statements of the same kind, e.g. two one-line function calls, stay
grouped with no blank line between them. A statement that spans more than one
line (a wrapped `expect(...)` chain, an `act(() => {…})` call) gets a blank line
on both sides, so short calls stay together and long ones breathe.

The pre-commit hook and CI fail on a violation — they do not fix it.
`npx eslint . --fix` fixes both rules by hand; Prettier then leaves the result
alone (it never adds or removes blank lines between statements, and it wraps
the braced bodies).

## Tailwind classes

`eslint-plugin-tailwindcss` runs two canonical-class rules against
`app/globals.css`:

- `no-unnecessary-arbitrary-value`: `w-[264px]` → `w-66`, `h-[60px]` → `h-15`.
  Only whole spacing steps are converted; fractional ones like `h-[6px]`
  (`h-1.5`) or `px-[9px]` are left alone.
- `enforces-canonical-classname`: `bg-[var(--icon-bg)]` → `bg-(--icon-bg)`,
  `data-[disabled]:` → `data-disabled:`, `min-w-[var(--x)]` → `min-w-(--x)`.

Both autofix with `npx eslint . --fix`.

## Commits

[Conventional Commits](https://www.conventionalcommits.org/):

```
<type>(<optional-scope>): <summary>
```

| type       | use for                                |
| ---------- | -------------------------------------- |
| `feat`     | new user-visible behavior              |
| `fix`      | bug fix                                |
| `docs`     | documentation, specs, archived changes |
| `test`     | tests only                             |
| `refactor` | no behavior change                     |
| `chore`    | tooling, deps, CI, config              |

The `commit-msg` hook rejects anything else, except git's own prefixes:
`Revert "..."`, `Merge ...`, `fixup! ...` and `squash! ...` are let through.

## Branches

Created per unit of work, never committed straight to `main`:

```
feat/<kebab>    fix/<kebab>    docs/<kebab>    chore/<kebab>
```

When the work maps to an OpenSpec change, reuse its slug
(`feat/settings-panel` for `openspec/changes/2026-12-27-settings-panel`).
Branch names are documented, not hook-enforced — renaming is cheap, and a hook
that blocks a `hotfix/` or a renamed branch costs more than it saves.

## Pre-commit hook

On `git commit`, for the staged files only, in order:

1. `prettier --write` (+ re-stage the formatted result)
2. `eslint` (includes the kebab-case filename rule)

Because the hook re-stages a formatted file **whole**, a partial `git add -p`
selection gets fully staged — commit whole files, not hunks.

On `commit-msg`: the Conventional Commits regex above.

## Performance reports

`npm run perf` runs Lighthouse three times against `out/index.html` using
`lighthouserc.json` and writes the reports to `.lighthouseci/` (gitignored):
JSON and HTML per run, plus `assertion-results.json`. It needs a build first
(`npm run build`) and Chrome — `CHROME_PATH` must be set if Chrome is not found
automatically. `lhci assert` prints any metric over its budget; open the
`.lighthouseci/*.html` report for the full details.

The budgets in `lighthouserc.json` are `warn` level, so the command never fails
a build and CI's perf step is `continue-on-error`. Reports are uploaded as the
`lighthouse-report` workflow artifact. The README badge and HTML report are
committed by the `Lighthouse badge` workflow (`workflow_run` after a successful
deploy, or `workflow_dispatch`) to the orphan `lighthouse` branch under
`lighthouse_results/` — they measure the deployed site, not `out/`.

`npm run analyze` writes Next's built-in bundle analyzer output to
`.next/diagnostics/analyze/` (`analyze.html` is the interactive view) for
inspecting payload size by module; it does not run Lighthouse.

## PWA and offline verification

`npm run build` runs `next build && serwist build`. Serwist's configurator mode
(`serwist.config.js`, worker source `app/sw.ts`) writes `out/sw.js` after the
static export; it lives in the ignored `out/` build output and is uploaded by
CI with the rest of `out/`. The precache manifest covers only the entry shell (page, referenced
scripts/styles, manifest, icons); fonts and lazy chunks such as the PDF
generator are excluded and cached on first use. `NEXT_PUBLIC_BASE_PATH` is
applied to precache URLs and the worker URL/scope.

Offline check against a production build (Chrome):

```bash
npm run build
python3 -m http.server 4173 --directory out
```

Open `http://localhost:4173/`, let the preview render, then use DevTools →
Network → Offline and reload. The workspace should render with saved Markdown,
the preview should regenerate and export a PDF using the active font, and font
options without cached files should be disabled with an "Available online"
indicator until back online. For the base-path build:

```bash
NEXT_PUBLIC_BASE_PATH=/markdown-cv npm run build
mkdir -p /tmp/pwa-check/markdown-cv && cp -r out/. /tmp/pwa-check/markdown-cv/
python3 -m http.server 4173 --directory /tmp/pwa-check
```

Open `http://localhost:4173/markdown-cv/` and repeat the manifest/offline checks.
In Application → Manifest, the icons resolve under `/markdown-cv/` and the app
can be installed; launching in standalone mode or installing warms all four
font families into the runtime cache.

Service worker rollback: reverting this feature does not remove workers already
installed in returning clients. To retire them, deploy a temporary `out/sw.js`
that unregisters itself and clears caches (`self.addEventListener("install", () =>
self.skipWaiting())`, then on `activate` call
`self.registration.unregister()` and delete the `serwist-*` caches) until
clients have updated.

## CI

`.github/workflows/deploy.yml` runs, in order: `npm run lint`,
`npm run format:check`, `npm test`, `npm run build`, `npm run perf`
(report-only, with the report artifact upload), then a second `npm run build`
with `NEXT_PUBLIC_BASE_PATH=/markdown-cv` for deployment. The perf step audits
a root-path build because the Lighthouse server serves `out/` from `/`, while
the deployed build serves assets under `/markdown-cv/`. Deploy only happens on
`main` after all steps pass.
