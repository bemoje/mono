---
'@bemoje/cli': patch
---

A subcommand with a name of one word and at most three characters (`ts`, `ws`, `add`) no longer gets a generated alias. The alias saved a letter or two, and took that letter from a longer command: `ts` took `t`, so `typecheck` got `ty`. To keep an alias on such a command, give it one with `.setAliases()`.

`addArgument` now throws on a command that has subcommands, as `command` and `addCommand` already did on a command that has arguments: a word after the command's name could otherwise be a subcommand or an argument. Adding a subcommand to a command with arguments is now also an error in the types. Options and an action on a command with subcommands work as before.

The help lists the aliases of the subcommands in a column of their own, so the names line up also for a subcommand without an alias. When no subcommand has an alias there is no such column.
