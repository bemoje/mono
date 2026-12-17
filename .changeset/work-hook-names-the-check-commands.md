---
'@bemoje/work': patch
---

The shell hook refuses each check command of devkit run by itself, and lets `vitest-precommit`, `vitest-prepush` and `--help` through; `dk run` and `dk tasks` are gone from it.
