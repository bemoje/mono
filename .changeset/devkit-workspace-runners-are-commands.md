---
'@bemoje/devkit': minor
---

`ws`, `wsp` and `wss` are commands like the others: `devkit for ws --help` shows its help, an option of devkit goes before the workspace (`devkit for ws --debug string run test`), and they print the `[START]` and `[DONE]` lines with `--debug`. Every word after the workspace goes to the package manager as it is, as before. Without a workspace they fail with `Missing argument`, where they printed their usage.
