---
'@bemoje/devkit': major
---

The help of devkit lists each command with a summary of one line. The rest is in the help of the command itself (`devkit tasks eslint --help`), and `run --list` shows the summaries.

- The commands that print a report are commands of `reports` (alias `r`), under a shorter name: `repo` is `reports repo-details` (alias `repo`), `count-lines-of-code` is `reports count-lines`, `list-imported-dependencies` is `reports deps`, `list-imported-node-dependencies` is `reports node-deps`, `list-imports-recursively-for` is `reports deps-for`, `list-lib-module-exports` is `reports lib-exports`, `list-import-statements` is `reports import-statements` and `list-imported-files` is `reports imported-files`.
- Removed: the options `--filepath` and `--dirpath` of `config`.
- The help lists `ws`, `wsp` and `wss` as `forWorkspace`, `forWorkspacesParallel` and `forWorkspacesSequential`. The short names run as before.
- New aliases: `cfg` (`config`), `clw` (`create-libs-workspace`), `cnm` (`clear-node-modules`), and the initials of each report (`d`, `df`, `nd`, `le`, `is`, `if`, `cl`).
- `reports import-statements` prints one import for each file a lib exports, by its subpath (`import { arrFindIndices } from '@bemoje/array/arrFindIndices'`), as `import type` for a type.
