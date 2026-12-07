---
'@bemoje/cli': minor
---

`execute()` of a command with subcommands is typed as the results of the actions of them all, where it was `unknown`. A subcommand without an action gives `undefined`. `addOption()`, `addArgument()` and `setVersion()` after `setAction()` keep the result type.
