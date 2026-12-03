<!--
  The title must follow Conventional Commits; it sets the next version.

  patch (0.0.x):  fix:, perf:
  minor (0.x.0):  feat:
  major (x.0.0):  feat!: or fix!: (breaking change)
  no release:     docs:, chore:, test:, ci:, style:
  varies:         revert: (undoes the original commit's version bump)

  'refactor' and 'build' aren't allowed: use chore:, or perf: when it's faster.

  Promotions (main → beta → stable) and syncs back down aren't
  merged with the button, which can only squash: add the `promote` label.
-->

## Release note

<!--
  This PR's line in the alpha and beta release notes, which are generated
  from the PRs since the last one. Without a note, the PR's title is used.
  One or two sentences for someone trying the prerelease: what changed and
  what to use. Write "None" to leave the PR out.

  Optional on PRs into main. Required on feat, fix and perf
  hotfixes into stable or beta, which are released straight away ("None"
  will do), and on breaking changes anywhere (say what to change).

  A promotion into stable instead carries the stable release's notes,
  written by hand under "## Release notes".
-->
