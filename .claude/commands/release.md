---
description: On main only. Commit, run the two gates and fix what they find, apply the changesets, push, then build and publish to npm
argument-hint: '[what to do differently]'
---

# Release

Get the repo into a state that can be released, then release it: everything committed, `yarn precommit` and `yarn prepush --force` passing, every changeset applied, all of it pushed, and then every workspace with a new version built and published to npm.

A published version cannot be taken back. So the order below matters, and nothing is built or published before step 6 is done: what goes to npm is exactly what is pushed.

A release is made from `main` only. Work is done on `dev` and merged into `main` before it is released, so what is on npm is always what `main` holds. Nothing is published from any other branch.

What the user wrote after `/release`: $ARGUMENTS

Follow it where it differs from the steps below, but for the branch: nothing written there allows a publish from another branch than `main`. When it is empty, decide everything yourself.

Wherever a step says "commit as `/commit` does", read `.claude/commands/commit.md` and follow all of it, its changeset steps included. Run every command from the repo root.

## 1. Check that a release can go through

These are cheap and each of them would otherwise fail late, after all the work.

- The branch: `git branch --show-current` has to print `main`. On any other branch, and with a detached HEAD, stop: say which branch it is, and that it is merged into `main` first (`git checkout main`, then `git merge dev`), after which `/release` is run again there. Do not switch the branch or merge yourself.
- `git fetch`, then `git status -sb` again. When the branch is behind its upstream, stop and say so: the push in step 6 would be refused.
- The npm token: `NPM_TOKEN` is set in the environment, or `.env` has a line that starts with `NPM_TOKEN=`. Check that it is there without printing it. Without it, stop: nothing can be published.

## 2. Commit what is there

Commit as `/commit` does. With a clean working tree and no workspace that needs a changeset there is nothing to commit, and that is fine.

## 3. Run the two gates until they pass

Run `yarn precommit`, then `yarn prepush --force`.

- `yarn precommit` runs the install, the fixers (which rewrite files), the typecheck and the tests.
- `yarn prepush --force` runs the install, the fixers, the checks (eslint, prettier, the check for missing tsdoc, typecheck, knip, the platform check), all tests with coverage, `readme` (which writes the READMEs with `--fix`, and else fails on one that is stale) and the check that every file is covered in full.

Each gate is a list of tasks (`yarn dk tasks <gate>`): a task is skipped when nothing it reads changed since it last passed, and works on the changed files where it can. With `--force` every task runs in full: the record of what passed is not looked at. Together they take minutes, so give them a long timeout.

A task that fails stops its gate, and the summary at the end names it. Find the cause, fix it, and run both again from the start, because the fixers and your own fix both change files: what did not change is skipped. Repeat until both pass.

- Fix the cause, not the check. Do not get a check to pass by turning a rule off, skipping or deleting a test, lowering a threshold, or adding to an ignore list. An ignore entry is right only when the tool is wrong about the thing it reports.
- Coverage that is missing gets a test. Tsdoc that is missing gets written.
- When a fix would change what a published function does, or you cannot tell whether the test or the code is the wrong one, stop and ask.
- When you cannot get it to pass, stop there and report. Nothing is versioned, pushed or published.

## 4. Commit what the gates changed

Commit as `/commit` does. A fix in a workspace's `src` needs a changeset like any other change, and those steps see to it. When the gates changed nothing, there is nothing to commit.

## 5. Apply the changesets

Run `yarn changeset status`. Every line that says `ok: changeset` is a version bump that is waiting. When there is none, leave out `yarn changeset version` and do the rest of this step, which then often has nothing to commit: a version that was bumped by hand still gets published in step 7.

- If a waiting bump is a `major` that you chose yourself in this run, ask before applying it: it is about to be published.
- `yarn changeset version` applies them: it raises the versions in the package.json files, writes the CHANGELOG.md files, deletes the changesets and runs `yarn install`. It refuses on a `DOUBLE BUMP`: when it does, stop and show the user those lines.
- The `DK` script in the root package.json runs the published devkit by its version (`yarn dlx -q @bemoje/devkit@<version>`). When that is not the version in `apps/devkit/package.json`, set it to that one, so that the script names the version that step 7 publishes. It is `yarn dlx` and not `npx`: npx would find the workspace of the same name in the repo and run that, which has no executable.
- Commit the result: `git add --all`, then `git commit -m "chore: version packages"`. This commit needs no changeset of its own.
- Run `yarn changeset status` once more. It has to exit 0 and list no workspace at all.

## 6. Push

`git push`, with `-u origin <branch>` when the branch has no upstream yet. Then `git status -sb` has to show a clean working tree that is not ahead of its upstream.

When the push is refused, stop and report. Do not force it.

## 7. Build and publish

Check the branch once more first: `git branch --show-current` has to print `main`. On any other branch, stop: nothing is built or published.

In this order, each one only when the one before it succeeded:

```sh
yarn build-lib 'libs/*'
yarn build-app 'apps/*'
yarn publish 'libs/*'
yarn publish 'apps/*'
```

Each of them is a devkit command (`yarn build-lib` is `yarn dk build-lib`) that handles all of its workspaces in one process and ends with a summary. The builds take minutes. A build is made and checked in the workspace's `dist` folder and, when it passed, moved to `.dist/libs/<dirname>` or `.dist/apps/<dirname>`, which is what `publish` publishes. A workspace is not built when `.dist` already holds a build of it from the files as they are now, or when it is private, and in CI not when its version is already on npm. A build that fails does not stop the other builds: the summary names the ones that failed. A version that is already on npm is not published again, and that counts as success. A publish waits for the selected workspaces its workspace depends on, and after a failure it starts nothing new. So running the four again after a failure is safe.

When one of them fails, stop at that command and find the cause.

- If fixing it means changing a file, go back to step 2 with the fix and come through steps 3 to 6 again before building. Never build or publish from a working tree with changes that are not committed and pushed.
- Do not raise a version by hand to get past a failure.
- A publish that says version bumps are pending means step 5 was not finished.
- A publish that npm refuses for the token (401, 403, a one-time password) is not yours to fix. Stop, and say which packages were published and which were not.

## 8. Report

- What was published, each as `name@version`, taken from the output of the two publish commands and the summary that ends each. When nothing was new, say that.
- The commits that were made, and the branch that was pushed.
- Whether `dev` holds the commits made on `main` here (`git log dev..main --oneline`). When it does not, say so: `git checkout dev`, then `git merge main`, brings it up.
- If you stopped early: at which step, why, and how far things got, which is what is committed, what is pushed and what is published.
