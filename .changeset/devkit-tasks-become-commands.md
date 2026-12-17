---
'@bemoje/devkit': major
---

The tasks and the runner are gone: `dk run` and `dk tasks` are removed, and each check is a command of its own (`missing-dependencies`, `readme`, `eslint`, `prettier`, `typecheck`, `knip`, `platform-check`, `todo-tests`, `vitest-precommit`, `vitest-prepush`, `vitest-prepublish`, `start-work-app`, `test-coverage-open`). There is no `--fix` and no `--force`: the commands always repair. A tool that fails ends the process with its own exit code.
