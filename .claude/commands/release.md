---
description: On main only. Commit, pass the two gates, apply the changesets, push, then build and publish to npm
argument-hint: '[what to do differently]'
---

What the user wrote after `/release`: $ARGUMENTS

Follow it where it differs from the steps, except for the branch: nothing written there allows a release from another branch than `main`.

A published version cannot be taken back, so nothing is built or published before everything is committed and pushed: what goes to npm is exactly what is pushed.

1. `git branch --show-current` must print `main`. On any other branch or a detached HEAD: stop, and say it is merged into `main` first. Never switch branch or merge yourself.
2. `git fetch`. Behind upstream: stop.
3. The npm token: `NPM_TOKEN` is set in the environment, or `.env` has a line starting with `NPM_TOKEN=`. Check it without reading or printing the value. Missing: stop.
4. Commit as `.claude/commands/commit.md` says, changesets included.
5. `yarn precommit`, then `yarn prepush --force`. After a fix, run both again from the start.
6. Fix the cause, not the check: no disabled rule, skipped test, lowered threshold or ignore entry. A fix that would change what a published function does: stop and ask. It cannot be made to pass: stop, nothing is versioned, pushed or published.
7. Commit what the gates changed, again as commit.md says.
8. `yarn changeset status`: every `ok: changeset` is a waiting bump. A waiting `major` that you chose yourself in this run: ask before applying.
9. `yarn changeset version`, left out when no bump waits (a version bumped by hand is still published). It refuses on a `DOUBLE BUMP`: stop and show the lines.
10. Set the `DK` script in the root package.json (`yarn dlx -q @bemoje/devkit@<version>`) to the version in `apps/devkit/package.json`. Keep `yarn dlx`: `npx` would find the workspace of the same name.
11. `git add --all`, then `git commit -m "chore: version packages"`: it needs no changeset of its own. Then `yarn changeset status` must list no workspace.
12. `git push`. Refused: stop, never force it.
13. Check once more that the branch is `main`. Not `main`: stop. Then, each only when the one before succeeded: `yarn build-lib 'libs/*'`, `yarn build-app 'apps/*'`, `yarn publish 'libs/*'`, `yarn publish 'apps/*'`.
14. After a failure, running them again is safe: what is already on npm is skipped. A fix that changes a file goes back through steps 4 to 12 before building again. Never raise a version by hand to get past it.
15. npm refuses the token (401, 403, a one-time password): stop, and say which packages were published and which were not.
16. Report what was published as `name@version`, the commits, the branch pushed, and whether `dev` holds the commits made on `main` (`git log dev..main --oneline`). If not, say that `git checkout dev`, then `git merge main` brings it up.
