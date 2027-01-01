---
'@bemoje/cli': major
---

Number options: with `type: 'number'` the values of an option are numbers, and a word that is no plain decimal, as `1e3` or `0x10`, is an error. `addsToDefault` makes a list add to its default in place of replacing it, and `hideFromConfig` is for a plugin that takes defaults from a config. `optionValuesOf` takes `defaultsOf: { cmd, options }`, and its values, `Option` and `Options` can be numbers, or undefined for an option that is turned off. A `[value]` option with both a default and an implicit value is typed as optional, and a flag takes no `choices`. The help shows a default of `0` and of an empty text, cuts a long default list short, and writes a backslash of a default once.

`Command` has four type parameters, the last its plugins: that of what the action returns is gone, with the type `ActionResult`, and `execute()` and `runCli` give `unknown`.

`hidden` of an option and of a command is `hideFromHelp`, and `setHidden` is `setHideFromHelp`.

New of an option: `listEndsBefore` ends a list before a word that is not one more of it, and `runsOnDefaultCommand` lets the action of an option of a command run for its default subcommand, as the other options of that command do.
