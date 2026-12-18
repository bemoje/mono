---
'@bemoje/work': patch
---

The shell hook refuses each check command of devkit run by itself, by its name or its short alias (`vitest prepublish` is one, `vitest precommit` and `vitest prepush` are not), and lets `--help` through; `yarn dk run` is refused when a word after `run` is a check command, also a quoted one (`'vitest prepublish'`); `dk tasks` is gone from it.
