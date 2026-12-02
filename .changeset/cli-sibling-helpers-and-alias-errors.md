---
'@bemoje/cli': minor
---

New helpers `getCommandAndSiblings` and `getCommandSiblings`: the subcommands of a command's parent, with and without the command itself.

A subcommand whose initials are taken by a sibling now gets no generated alias. It used to get one of the first two letters of each word (`bundle` got `bu` beside `build`). To give it an alias, use `.setAliases()` or `.addAliases()`.

The error of `addAliases` for an alias that a sibling command has now names the command and the sibling, and lists the aliases of every sibling.
