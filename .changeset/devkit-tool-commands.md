---
'@bemoje/devkit': minor
---

New commands that run the tools of the repo with its settings: `knip`, `check-prettier`, `fix-prettier`, `check-eslint`, `fix-eslint`, `vitest`, `typecheck` (tsc) and `ts` (node with tsx, for a TypeScript file). Every word after the command goes to the tool as it is, after the defaults, and a default is left out when the words give that option themselves (`--cache-location x`, `--cache-location=x`, `--no-cache`, `--project` for `-p`). Each runs the bin of the tool's package with node, not through yarn, and devkit exits with the tool's exit code. `devkit <tool> --help` shows the tool's own help, and `devkit --help` lists them with their defaults. `build-readme` and `test-coverage` run prettier and vitest the same way, and `test-coverage` now shows what vitest writes to stderr. These commands, like `ws`, `wsp` and `wss`, start without loading the rest of the command line, and have no short alias.
