---
description: Commit everything that is changed, with a changeset for every published workspace that needs one
argument-hint: '[commit message, or what to do differently]'
---

What the user wrote after `/commit`: $ARGUMENTS

Use it as the commit message when it reads like one. Otherwise follow it where it differs from the steps.

1. Run from the repo root: `yarn dk changeset` is a devkit command.
2. Read `git diff HEAD`. Everything not ignored goes into one commit. An untracked file that looks like it does not belong (a credential, a data dump, scratch): stop and ask.
3. `yarn dk changeset status`, also on a clean working tree: it lists every published workspace with unreleased changes, also ones this commit does not touch.
4. Its verdicts. `NEEDS A CHANGESET`: write one. `ok: changeset`, `ok: bumped by hand`: nothing, but for step 5. `ok: seen`: nothing; a change that alters nothing that is built or published (not a fix, not a rename that reaches a user) is marked with `yarn dk changeset seen <workspaces...> --why "<one line>"` instead of a changeset, after its diff is read. `DOUBLE BUMP`: stop, commit nothing, show the lines.
5. `ok: changeset` on a workspace this commit changes: read that changeset, and write one more if its text does not cover the change or the bump is too small.
6. Write none for a workspace the table does not list. The exception is the files listed below the table as what every build reads (devkit's build code, root tsconfig, root package.json fields): read that diff, and write a changeset only if it alters what is built or published.
7. An app whose only reason is `bundles ...`: run `yarn dk changeset rebundle`, do not write one by hand.
8. Every other workspace: `.changeset/<what-changed-in-kebab-case>.md`, one file per change that belongs together, the package names as the table prints them. Not `yarn dk changeset add --all`: it gives every workspace the same bump and text, and commits by itself.
9. The bump: `patch` is a fix or unnoticeable, `minor` is something new that breaks nothing, `major` is they have to change their code.
10. The text is for the user of the package: what is different for them. It is not the commit message.
11. `yarn dk changeset status` again: exit 0, no `NEEDS A CHANGESET` left.
12. `git add --all`, then `git commit -m "<type>: <what changed>"`: one line, with `fix:`, `feat:`, `refactor:`, `docs:`, `test:` or `chore:` as `git log` shows them. Only changesets: `chore: add changesets`. Do not push.
13. Report the hash, the message, each changeset with its bumps, and why any bump is a `major`.
