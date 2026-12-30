---
description: Commit everything that is changed, with a changeset for every published workspace that needs one
argument-hint: '[commit message, or what to do differently]'
---

What the user wrote after `/commit`: $ARGUMENTS

Use it as the commit message when it reads like one. Otherwise follow it where it differs from the steps.

1. Read `git diff HEAD`. An untracked file that looks like it does not belong (a credential, a data dump, scratch): stop and ask.
2. `yarn dk changeset status`, also on a clean working tree: it lists every published workspace with unreleased changes, also ones this commit does not touch.
3. Its verdicts. `NEEDS A CHANGESET`: write one. `ok: changeset`, `ok: bumped by hand`: nothing, but for step 4. `ok: seen`: nothing; a change that alters nothing that is built or published (not a fix, not a rename that reaches a user) is marked with `yarn dk changeset seen <workspaces...> --why "<one line>"` instead of a changeset, after its diff is read. `DOUBLE BUMP`, `PRIVATE IN A CHANGESET` (a changeset names a private workspace, which gets none), `UNKNOWN IN A CHANGESET` (a name no workspace has): stop, commit nothing, show the lines.
4. `ok: changeset` on a workspace this commit changes: read that changeset, and write one more if its text does not cover the change or the bump is too small.
5. Write none for a workspace the table does not list, but in two cases. The files listed below the table as what every build reads (devkit's build code, root tsconfig, root package.json fields): read that diff, and write a changeset only if it alters what is built or published. A change of `yarn.lock`, which the table does not count: a published app whose build bundles its dependencies (`bundleDependencies`) gets a patch.
6. An app whose only reason is `bundles ...`: `yarn dk changeset rebundle`, not by hand.
7. Every other workspace: `.changeset/<what-changed-in-kebab-case>.md`, one file per change that belongs together, the package names as the table prints them. Not `yarn dk changeset add --all`: it gives all that changed one bump and one text, and commits by itself. The text says what is different for the user of the package.
8. `yarn dk changeset status` again: exit 0, no `NEEDS A CHANGESET` left.
9. The gate, from the root of the checkout committed in (the repo's, or a worktree's), as CLAUDE.md, Gates says: `set -o pipefail; yarn precommit --no-color 2>&1 | tee <main checkout>/.work/<directory>/gate-<role>.log | tail -15`, the role `lead` or the sub agent's, the directory that of the work this commit is for, or the scratchpad when none. A failed gate: read the log, do not run it again to see the error, and commit nothing. Left out where the caller's own gate comes right before or after this commit: [/push](push.md) steps 1 and 3, [/release](release.md) steps 5, 8 and 13.
10. With no edit after the gate, whose pass is only for the tree it ran on: `git add --all`, then `git commit -m "<type>(<scope>): <what changed>"`, the type as `git log` shows them. The scope is the workspace changed (several: `devkit, work`) or the part of the repo that is no workspace (`scripts`, `deps`, `claude`); none when no one part is changed (`chore: version packages`). Only changesets: `chore: add changesets`. Do not push.
11. Report the hash, the message, each changeset with its bumps, and why any bump is a `major`.
