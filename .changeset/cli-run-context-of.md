---
'@bemoje/cli': minor
---

New types `RunContextOf` and `RunContextAny`. `RunContextOf<typeof command>` is the `RunContext` of a command: its arguments, its options with those it inherits, and its subcommands, so an action handler outside the command line can take the context of its own command. `RunContextAny` is a `RunContext` of any arguments, options and subcommands.
