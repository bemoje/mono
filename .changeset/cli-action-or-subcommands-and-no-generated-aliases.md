---
'@bemoje/cli': major
---

- A command has an action or subcommands, not both: `setAction()` on a command with subcommands throws, and so does `command()` or `addCommand()` on a command with an action.
- No alias is generated from the name of a subcommand (`build-project` got `bp`): a command has the aliases it is given with `setAliases()` or `addAliases()`. One that is the name or an alias of a sibling is an error.
