---
'@bemoje/devkit': major
---

Every task of `run` is a command of its own under `tasks` (alias `t`): `devkit tasks eslint [globs...]` is `devkit run eslint [globs...]`, with `--plan`, `--force`, `--concurrency`, and `--fix` where the task can repair what it checks.

- Removed, each replaced by the task of that purpose: `fix-empty-files` (`tasks empty-files --fix`), `fix-dash-chars` (`tasks dash-chars --fix`), `fix-index-ts` (`tasks index-ts --fix`), `fix-workspace-imports` (`tasks workspace-imports --fix`), `fix-missing-dependencies` (`tasks missing-dependencies --fix`), `fix-all` (`run empty-files dash-chars index-ts workspace-imports missing-dependencies --fix`) and `build-readme` (`tasks readme --fix`). Without `--fix` each only checks. `missing-tsdoc-files`, `missing-coverage-files` and `platform-check` keep their names under `tasks` and are tasks: skipped when nothing they read changed, unless `--force`.
- Gone with them: the arguments `[dirnames...]` and `[wsPaths...]`, and the options `--yes`, `--add-to-staged`, `--ignore`, `--dryRun` (the run without `--fix` lists the same), `--quiet`, `--silent`, `--workspaces`, `--fixes` and `--check` (`missing-coverage-files` always fails on a file that is not covered).
- The first option that is none of the command's, and every word after it, go to the tool of the task, for `eslint`, `prettier`, `knip`, `typecheck`, `test` and `test-coverage`: `devkit tasks eslint --max-warnings 0`, `devkit tasks test libs/array -t 'a name'`. A `--` before them does the same (`devkit tasks eslint -- --max-warnings 0`), but PowerShell drops a bare `--` before yarn sees it. Such a run is never skipped and is not recorded as a pass. It is refused for a task that starts no tool, and when more than one task is named.
- devkit starts as fast as before for a command that is no task: the tasks are loaded only for `tasks`, `run` and `--interactive`.
