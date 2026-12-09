---
'@bemoje/bfind': major
---

`bfind config` has subcommands in place of its options: `edit` opens the editor (also for a config that is not valid, to fix it), `path` (was `--path`), `paths` lists what is in the folder of the config, `history` shows where the copies of earlier configs are, `restore <file>` goes back to one, and `reset` (was `--reset`). Every config that differs from the one before is kept as a copy. `restore` and `reset` ask first, unless `-y`. Each subcommand has a short alias: `e`, `p`, `ps`, `t`, `h`, `r`, `R`.
