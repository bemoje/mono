---
'@bemoje/devkit': patch
---

The stdout of a command holds only what the command prints: `devkit --version` prints the version alone, and `devkit repo --json` is JSON. The `[START]` and `[DONE]` lines are printed only with `--debug`, and not for the help, the version or a command line that is wrong. The log lines of a command two levels down name it in order (`devkit repo tags`, it was `repo devkit tags`).
