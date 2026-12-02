---
'@bemoje/devkit': minor
---

devkit is the one command line of the repo:

- New commands: `build-lib <workspaces...>` and `build-app <workspaces...>` build the selected workspaces, and `publish <workspaces...>` publishes their builds, from `.dist` in the repo root, with NPM_TOKEN (`--dry-run`). A workspace is selected by its directory name, its path, its package name or a glob over any of them (`'libs/*'`), also comma-separated. They run in the one devkit process, up to `--concurrency` at a time (10), with the workspace's name in front of each line, and end with a summary: built, skipped and why, failed; or published, already on npm, private, failed, not started. One build that fails does not stop the others. `publish` publishes a workspace after the selected ones it depends on, starts nothing new after a failure, and checks for pending version bumps once. `--force` builds even when dist is current; a private workspace is never built. An app is built as the `"devkit": { "build": { ... } }` field of its package.json says (`bundleDependencies`, `external`, `optionalImport`, `copy`), and a workspace needs no scripts.
- `changeset status|rebundle|add|plan|version` is the changeset tool, and `ws`, `wsp` and `wss` run a yarn command in one or in the selected workspaces: every word after the command goes to yarn as it is, and they start without loading the rest of the command line.
- It loads only the command it runs, so it starts faster. `build-app` loads tsup only when it runs, and says so where tsup is not installed.
- `fix-dash-chars` leaves the dist folders alone: it wrote into built files and their source maps.
- `changeset`: a lib no longer needs a changeset for a change in a lib it uses, which it no longer carries; `rebundle` is for the apps, which do carry them. A change to an examples or benchmark file is not counted, the root's devDependencies are among what every build reads, and what every build reads follows from what the build commands import.
