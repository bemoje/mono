---
'@bemoje/devkit': minor
---

devkit is the one command line of the repo:

- New commands: `build-lib` and `build-app` build the workspace in the current directory (an app with `--bundle-dependencies`, `--external`, `--optional-import`, `--copy`, and either with `--force`), `publish` publishes its dist folder with NPM_TOKEN (`--dry-run`), `changeset status|rebundle|add|plan|version` is the changeset tool, `ws`, `wsp` and `wss` run a yarn command in one or in the selected workspaces, and `test-coverage` runs the tests with coverage unless nothing changed.
- It loads only the command it runs, so it starts faster. `build-app` loads tsup only when it runs, and says so where tsup is not installed.
- `fix-dash-chars` leaves the dist folders alone: it wrote into built files and their source maps.
- `changeset`: a lib no longer needs a changeset for a change in a lib it uses, which it no longer carries; `rebundle` is for the apps, which do carry them. A change to an examples or benchmark file is not counted, the root's devDependencies are among what every build reads, and what every build reads follows from what the build commands import.
