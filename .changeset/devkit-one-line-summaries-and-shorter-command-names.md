---
'@bemoje/devkit': major
---

The help of devkit lists each command with a summary of one line. The rest is in the help of the command itself (`devkit tasks eslint --help`), and `run --list` shows the summaries.

- Renamed: `count-lines-of-code` is `count-lines`, `list-imported-dependencies` is `list-deps`, `list-imported-node-dependencies` is `list-node-deps`, `list-imports-recursively-for` is `list-deps-for` and `list-lib-module-exports` is `list-lib-exports`. `repo` is `repo-details`, and still works as an alias.
- Removed: the options `--filepath` and `--dirpath` of `config`.
- The help lists `ws`, `wsp` and `wss` as `forWorkspace`, `forWorkspacesParallel` and `forWorkspacesSequential`. The short names run as before.
- New aliases: `cfg` (`config`), `clw` (`create-libs-workspace`), `cnm` (`clear-node-modules`), and the initials of each list command (`ld`, `ldf`, `lnd`, `lle`, `lis`, `lif`, `cl`).
- `list-import-statements` prints one import for each file a lib exports, by its subpath (`import { arrFindIndices } from '@bemoje/array/arrFindIndices'`), as `import type` for a type.
