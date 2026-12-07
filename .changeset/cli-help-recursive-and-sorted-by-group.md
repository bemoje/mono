---
'@bemoje/cli': minor
---

- New: `help.recursive` lists every subcommand below the command, each indented under its parent, with the path of its ancestors' aliases in the alias column (`s s | sub`).
- With `sortSubcommands`, the commands without a group come first, then the groups by name, each sorted by name.
