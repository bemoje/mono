---
'@bemoje/devkit': major
---

The tasks and the runner are gone: `dk tasks` is removed, `dk run` now runs the commands named after it in one process (`dk run eslint 'vitest precommit'`), and each check is a command of its own (`missing-dependencies`, `readme`, `eslint`, `prettier`, `typecheck`, `knip`, `platform-check`, `todo-tests`, `vitest precommit`, `vitest prepush`, `vitest prepublish`, `start-work-app`, `test-coverage-open`). There is no `--fix` and no `--force`: the commands always repair. A tool that fails ends the process with its own exit code. Every command has a short alias (`yarn dk --help`), the checks are listed as Gate Commands, `vitest precommit`, `vitest prepush`, `vitest prepublish` and `vitest run <files>` are subcommands of `vitest`, `report repo-details` is `report details`, and `clear-node-modules` asks before it removes, unless `--yes`.
