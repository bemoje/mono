---
'@bemoje/devkit': major
---

Every task of `run` is a command of its own: `devkit eslint [globs...]` is `devkit run eslint [globs...]`, with `--plan`, `--force`, `--concurrency`, and `--fix` where the task can repair what it checks.

- Removed, each replaced by the task of that purpose: `fix-empty-files` (`empty-files --fix`), `fix-dash-chars` (`dash-chars --fix`), `fix-index-ts` (`index-ts --fix`), `fix-workspace-imports` (`workspace-imports --fix`), `fix-missing-dependencies` (`missing-dependencies --fix`), `fix-all` (`run empty-files dash-chars index-ts workspace-imports missing-dependencies --fix`) and `build-readme` (`readme --fix`). Without `--fix` each only checks. `missing-tsdoc-files`, `missing-coverage-files` and `platform-check` keep their names and are tasks: skipped when nothing they read changed, unless `--force`.
- Gone with them: the arguments `[dirnames...]` and `[wsPaths...]`, and the options `--yes`, `--add-to-staged`, `--ignore`, `--dryRun` (the run without `--fix` lists the same), `--quiet`, `--silent`, `--workspaces`, `--fixes` and `--check` (`missing-coverage-files` always fails on a file that is not covered).
- The words after `--` go to the tool of the task, for `eslint`, `prettier`, `knip`, `typecheck`, `test` and `test-coverage`: `devkit eslint -- --max-warnings 0`, `devkit test libs/array -- -t 'a name'`. Such a run is never skipped and is not recorded as a pass. It is refused for a task that starts no tool, and when more than one task is named.
