---
'@bemoje/cli': patch
---

Fixed:

- A replaced `compareOptions` of the help is called as a method of it.
- An alias that a sibling has adds nothing: `addCommand` adds no subcommand, and `addAliases` none of its aliases.
- `setHideFromHelp`, `setUnknownOptionsAsArguments` and `setFirstArgumentEndsOptions` are off when passed `undefined`. With nothing passed they are on.
- The error for a required argument after one with a default value says that the one before is required.
