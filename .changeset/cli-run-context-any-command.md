---
'@bemoje/cli': major
---

The context of any command is a plain `RunContext`, and `RunContextOf` of a command with subcommands is its context, not `never`.

- `ctx.cmd` is the command as it is read: an `ICommand` with its subcommands typed and `renderHelp()`. Code that called another method of `Command` on it, or read `logger`, `action` or the settings of `Command`, uses the command itself or `ctx.logger`.
- `SubCommands` holds `ICommand`s: every command is one.
- The protected `optionsBelow()` of `Command` is removed.
