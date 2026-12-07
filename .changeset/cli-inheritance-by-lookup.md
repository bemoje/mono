---
'@bemoje/cli': major
---

A subcommand looks up what it inherits when it is needed, so an option, a middleware or `setVersion` added to a parent after `command()` reaches it too. It used to be copied when the subcommand was created.

- `cmd.options` now holds only the options added to that command. `getCommandOptions(cmd)`, a new export, gives these and the inherited ones, and `findOption` and the help search them.
- `addOption` now also throws for a long name or a short flag in use by an option of a descendant.
- `Option` has `builtin`, set on `--help`, `--debug` and `--version`.
