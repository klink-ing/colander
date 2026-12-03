# CLAUDE.md

Guidance for Claude Code and other agents working in this repository.

## Releasing

Releases run on [`klink-ing/release-kit`](https://github.com/klink-ing/release-kit), pinned in the
workflows. `main` publishes `X.Y.Z-alpha.N` to `@alpha` on every `feat`/`fix`/`perf` merge;
`beta` → `@beta` and `stable` → `@latest` move only by promotion (the `promote` label) or a hotfix
PR. There is no `release.config.mjs`: the kit owns the config.

**Status: pre-stable.** The API still changes often. `latest` is `3.0.0`, cut by #22 before the
prerelease line existed rather than as a deliberate stable release. Open a promotion into
`stable`, or a PR into it, only when asked: that is the stable cutover. `2.x` is deprecated.

Before writing a PR title or description, opening a promotion or hotfix, or writing release
notes, read `docs/agents/releasing.md`.

## Agent skills

### Issue tracker

Issues live in GitHub Issues on `klink-ing/colander` (via the `gh` CLI). See `docs/agents/issue-tracker.md`.

### Triage labels

Default vocabulary: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: one root `GLOSSARY.md` + `docs/adr/`. See `docs/agents/domain.md`.
