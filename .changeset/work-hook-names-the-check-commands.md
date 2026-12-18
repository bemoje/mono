---
'@bemoje/work': patch
---

The shell hook refuses each check command of devkit run by itself, by its name or its short alias (`vitest prepublish` is one, `vitest precommit` and `vitest prepush` are not), and lets `--help` through; `dk tasks` is gone from it.
