---
'@bemoje/cli': patch
---

Fixed:

- A replaced `compareOptions` of the help is called as a method of it.
- An alias that a sibling has changes nothing: `addCommand` adds no subcommand, `addAliases` none of its aliases, and `setAliases` keeps those there are.
- `addCommand` adds no subcommand when its callback throws.
- `setHideFromHelp`, `setUnknownOptionsAsArguments` and `setFirstArgumentEndsOptions` are off when passed `undefined`. With nothing passed they are on.
- The error for a required argument after one with a default value says that the one before is required.
- A help that truncates cuts no character in half, as an emoji.
