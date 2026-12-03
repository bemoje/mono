---
'@bemoje/devkit': minor
'@bemoje/monorepo': minor
---

- devkit has a command `run <names and globs...>` that runs tasks of the repo: the three gates (`precommit`, `prepush`, `prepublish`) and each fixer and check they are made of (`run --list` names them). A task is skipped when nothing it reads changed since it last passed, by a record of file hashes in `.cache/tasks/record.json`, and works on the changed files where it can: Prettier on the changed files, ESLint and the tests on the changed files and what imports them. Tasks that have no order between them run side by side (`--concurrency`, 4 by default). `--plan` prints what would run and why, `--force` ignores the record, and a glob after the names narrows the run to those files.
- `fix-missing-dependencies` prints what its `yarn add` commands write through its logger, and no longer holds the process while one runs.
- `missing-coverage-files` finds the vitest config whichever of vitest's own file names it has (`vitest.config.ts`, `.mts`, `.js`, `.mjs` and so on), not only `vitest.config.js`.
- `fix-empty-files` deletes only what is in the repo it is run for: it resolved the files against the current folder.
- `runChild` takes a `signal`: when it is aborted the child is ended, with every process it started.
