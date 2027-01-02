---
'@bemoje/cli': patch
---

Fixed:

- A method `compareOptions` that replaces the one of the help is called as a method of the help, so `this` works in it.
- An alias that another subcommand has is an error that changes nothing: `addCommand` adds no subcommand, `addAliases` adds no alias, and `setAliases` leaves the aliases as they are.
- `addCommand` adds no subcommand when its callback throws.
- `setHideFromHelp`, `setUnknownOptionsAsArguments` and `setFirstArgumentEndsOptions` turn their setting off when they are passed `undefined`. Without a parameter they turn it on.
- The error for a required argument after an argument with a default says that the argument before it is required.
- Help that truncates its lines does not cut a character in half, such as an emoji.
