---
description: From dev or main. Raise the dependencies (each major worth it a task first), merge dev into main, fix the Dependabot alerts, commit, pass the two gates, apply the changesets, push, build and publish to npm from main, then bring dev up
argument-hint: '[what to do differently]'
---

What the user wrote after `/release`: $ARGUMENTS

Follow it where it differs from the steps, except for the branch: nothing written there allows a release from another branch than `main`.

A published version cannot be taken back, so nothing is built or published before everything is committed and pushed: what goes to npm is exactly what is pushed.

The upgrades:

- `yarn dk report outdated`. It fails: stop. Keep the list.
- In range: `yarn up -R <names>`, every name of its "in range" group. Then `git status --short` lists only `yarn.lock`; a changed `package.json`: stop, and say which. No changeset: `yarn dk changeset status` does not count `yarn.lock`, and nothing published carries it, but for a published app whose build bundles its dependencies (`bundleDependencies`): that one gets a patch. Commit as `.claude/commands/commit.md` says.
- Beyond the range: raise to the version of the "raise to" column, not `latest`; "newer held" says why the newer ones are not. For each, read its release notes or changelog. Worth doing when it fixes a security issue, the installed major is no longer maintained, or it brings something the repo uses or removes a workaround. Not when it is only churn. Each one worth doing is a task of its own on `dev`, as [/task](task.md) says, one at a time; the release waits until they are closed.
- Held: not touched. A peer range that forbids a version, and a patch that pins a package, need no entry: `yarn dk report outdated` finds them. A major judged not worth doing for a lasting reason that no check knows is an entry of `holds` in `repo.config.ts`, with its reason, in the commit of the upgrades. `yarn dk constraints` only warns when a workspace declares one past its bound. Only the owner removes one.

Started on `dev`, before step 1: the upgrades, then commit and push as [/push](push.md) says, its gate included, and `git status --short` and `git log origin/dev..dev --oneline` must both print nothing. Only then `git checkout main`, then `git merge dev`. Either refused or in conflict, or a push that `/push` could not make: stop, never force, and say which branch is checked out.

1. `git branch --show-current` must print `main`. On any other branch or a detached HEAD: stop. No other switch of branch or merge than the ones written here.
2. `git fetch`. Behind upstream: stop.
3. The npm token: `NPM_TOKEN` is set in the environment, or `.env` has a line starting with `NPM_TOKEN=`. Check it without reading or printing the value. Missing: stop.
4. Open Dependabot alerts: `gh api 'repos/{owner}/{repo}/dependabot/alerts?state=open' --paginate --jq '.[] | "#\(.number) \(.security_vulnerability.severity) \(.security_vulnerability.package.name) \(.security_vulnerability.vulnerable_version_range) -> \(.security_vulnerability.first_patched_version.identifier // "none")"'`. It fails: stop. Keep the list. GitHub reads the alerts from `main`, so each stays open until the push of step 14. Fix each in the tree: `yarn why <package>` shows the versions in use, and the package is raised with `yarn up <package>` (or `yarn up -R <package>`), or with a `resolutions` entry in the root `package.json` when a dependent holds it back, until no version in the vulnerable range is left. A patched version younger than the age gate (`npmMinimalAgeGate` of `.yarnrc.yml`) is passed over by yarn: take it with `yarn up -R --no-time-gate <package>`. No patched version, or it cannot be raised: stop and ask.
5. Started on `main`: the upgrades, as above. A major worth doing: stop, and say so; the release starts again from `dev`. Started on `dev`: done before the merge.
6. Commit as `.claude/commands/commit.md` says, changesets included.
7. `yarn prepush`, then `yarn prepublish`. After a fix, run both again from the start.
8. Fix the cause, not the check: no disabled rule, skipped test, lowered threshold or ignore entry. A fix that would change what a published function does: stop and ask. It cannot be made to pass: stop, nothing is versioned, pushed or published.
9. Commit what the gates changed, again as commit.md says.
10. `yarn dk changeset status`: every `ok: changeset` is a waiting bump. A waiting `major` that you chose yourself in this run: ask before applying.
11. `yarn dk changeset version`, left out when no bump waits (a version bumped by hand is still published). It refuses on a `DOUBLE BUMP`, `PRIVATE IN A CHANGESET` or `UNKNOWN IN A CHANGESET`: stop and show the lines.
12. `git diff` of the `package.json` and `CHANGELOG.md` files that step 11 changed: each version and entry is what is meant to go to npm. Not: stop, and say which.
13. `git add --all`, then `git commit -m "chore: version packages"`: it needs no changeset of its own. Then `yarn dk changeset status` must list no workspace but those that are `ok: seen`.
14. `git push`. Refused: stop, never force it.
15. List the open alerts again as in step 4: every alert of the first list must be gone. GitHub reads the push first, so look again every 30 seconds for up to five minutes before calling one still open. Still open: stop, and say which.
16. Check once more that the branch is `main`. Not `main`: stop. Then, each only when the one before succeeded: `yarn dk build --all`, `yarn dk publish 'libs/*'`, `yarn dk publish 'apps/*'`.
17. After a failure, running them again is safe: what is already on npm is skipped. A publish that ends with `published, not served by npm yet` is no failure of the package: npm has accepted it, so wait some minutes and run the same publish again until it lists the package as `already on npm`, then go on with the next one. A fix that changes a file goes back through steps 6 to 15 before building again. Never raise a version by hand to get past it.
18. npm refuses the token (401, 403, a one-time password): stop, and say which packages were published and which were not.
19. `git checkout dev`, `git merge main`, `git push`: then `git log dev..main --oneline` prints nothing. Report what was published as `name@version`, what the upgrades raised, the majors done and those left out with why, the alerts that were closed, the commits, the branches pushed, and which branch is checked out. After a stop, say which branch is checked out and do not switch.
