# Releasing: PRs, branches and release notes

Colander releases with [`klink-ing/release-kit`](https://github.com/klink-ing/release-kit): `main` publishes `@alpha`, `beta` publishes `@beta`, `stable` publishes `@latest`. The rules below are copied from the kit's README, between its `agent-rules` markers; when those change, copy them again.

In this repo, `stable` is still at v3.0.0, from before the kit, so a promotion into it is started by hand (see Branches) until the first one lands. That promotion is the stable cutover: see "Releasing" in `CLAUDE.md`.

## Pull requests

PRs are squash-merged, so the title becomes the commit subject and the description becomes its body. Both feed the release.

**Title:** [Conventional Commits](https://www.conventionalcommits.org), checked in CI: `type(scope): description`, with `feat`, `fix`, `perf`, `docs`, `chore`, `test`, `ci`, `style` or `revert` (`refactor` and `build` are rejected). The type sets the next version: `feat` is a minor release, `fix` and `perf` a patch, and `!` just before the colon a major (`feat!:`, `feat(pill)!:`). Mark a change `!` only if it breaks something in the last stable release. `docs`, `chore`, `test`, `ci` and `style` don't release. A `feat`, `fix` or `perf` title is also the PR's line in the alpha and beta release notes when it has no release note, so write it to read well there.

**Description:** keep it short: what changed and why, then a test plan. Don't start a line with `BREAKING CHANGE:` unless the PR is one; that line alone makes the next release a major.

## Branches

- Feature work goes into `main` (squash-merged) and is released to `@alpha`.
- `beta` (`@beta`) and `stable` (`@latest`) move by promotion: a PR from `main` into `beta` or `stable`, or from `beta` into `stable`, merged by adding the `promote` label, never the merge button (a required check keeps it shut). The bot waits for the PR's checks, then fast-forwards the target to the commit the head was on when the label was added. If `main` moves on before it lands, the newer commits stay out: the bot closes the PR, and they need a promotion of their own. Merging into `main` before adding the label puts those commits in.
- A promotion publishes to npm, so open one, add the label, or start the workflow only when asked. To open one: `gh pr create --base beta --head main`.
- A target branch created before the repo adopted the kit has no `promote.yml`, and the label does nothing there. Start the run from `main` instead: `gh workflow run promote.yml --ref main -f pr=<number>`.
- There's no releasing an arbitrary commit: a promotion moves the target to where the head was when the label was added. To hold a release candidate while `main` moves on, promote it into `beta`, then promote `beta` into `stable` when it's ready.
- A hotfix is a PR straight into `stable` or `beta`. It releases as soon as it merges, and the release workflow merges it back down. Until that sync lands, promotions into that branch are refused.
- Branch names need a folder (`claude/…`, `fix/…`).

## Release notes

Notes are read from PR descriptions when the release is made, so they can still be fixed after merging.

**Alpha and beta releases, and hotfixes:** generated, one line per `feat`, `fix` and `perf` PR, with breaking changes listed first. The line is the first paragraph of the PR's `## Release note`, or its title without one. Write the note for someone trying the release: what changed and what to use, in one or two sentences (at most 300 characters, no list).

- Into `main`: a note is optional. Write one when the title alone wouldn't tell a tester what changed. `None` leaves the PR out, for changes nobody using the package would notice, like docs sites and demos.
- Into `stable` or `beta` (a hotfix): `feat`, `fix` and `perf` PRs need a note; `None` will do.
- Breaking changes, into any branch: a real note, saying what changed and what to do about it.

**Stable releases:** written by hand on the promotion PR into `stable`, under `## Release notes`, and published as written. If the promotion releases anything, its "Release notes preview" check fails until they're written (`None` doesn't count), and the promote bot won't land it.

Write them against the last stable release, not the last alpha or beta: someone upgrading from it never saw the prereleases in between.

```sh
git describe --tags --abbrev=0 --exclude='*-*' origin/stable
```

- Cover what's new or different since that release: one entry per change a user would notice, however many PRs it took.
- Leave out what only mattered while building it: fixes to bugs no stable release had, and renames or tweaks to options that never shipped. To tell whether something shipped, look at the tag: `git grep <name> <tag>`, `git show <tag>:<path>`.
- Open with a sentence or two on what the release is about, then `### Breaking changes` (with what to do), `### Features` and `### Fixes` as needed, as short bullets. Name the option or export to use; leave how it works to the docs.
- The section ends at the next `##` heading or a `---` line, so put anything else, like a footer, after one.
- The PR's "Release notes preview" comment shows the version, warns when it's a major, lists every change since the last stable release to write from, and shows the notes exactly as they'll be published.
