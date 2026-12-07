---
'@bemoje/devkit': major
---

The help of devkit lists each command with a summary of one line. The rest is in the help of the command itself (`devkit tasks eslint --help`), and `run --list` shows the summaries.

- The commands that print a report are commands of `report`, under a shorter name: `repo` is `report repo-details` (alias `repo`), `count-lines-of-code` is `report count-lines`, `list-imported-dependencies` is `report deps`, `list-imported-node-dependencies` is `report node-deps`, `list-imports-recursively-for` is `report deps-for`, `list-lib-module-exports` is `report lib-exports`, `list-import-statements` is `report import-statements` and `list-imported-files` is `report imported-files`.
- Removed: the options `--filepath` and `--dirpath` of `config`.
- New aliases: `cfg` (`config`) and `cl` (`report count-lines`).
- `report import-statements` prints one import for each file a lib exports, by its subpath (`import { arrFindIndices } from '@bemoje/array/arrFindIndices'`), as `import type` for a type.
