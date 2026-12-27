<!-- prettier-ignore-start -->
<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
<!-- prettier-ignore-end -->

<!-- prettier-ignore-start -->
<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
<!-- prettier-ignore-end -->

## Development workflow

`docs/development.md` is the source of truth for tooling, ESLint rules, TypeScript
version and the pre-commit hook. Read it before your first change.

What tooling does **not** enforce, so you have to get right yourself:

- One branch per unit of work: `feat/<kebab>`, `fix/<kebab>`, `docs/<kebab>`,
  `chore/<kebab>`, reusing the OpenSpec change slug when one exists
  (`feat/settings-panel` for change `2026-12-27-settings-panel`).
- Never `git commit --no-verify` to dodge a hook — fix the cause.
- Run `npm test` before committing; tests run in CI, not in the pre-commit hook.

Everything else — kebab-case filenames, Prettier formatting, blank lines and
braces, Tailwind class names, Conventional Commits — is enforced by
`npm run lint`, `npm run format:check` and the git hooks, which fail with the
rule to follow. `npm run format` and `npx eslint . --fix` fix most of it.
