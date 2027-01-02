---
'@bemoje/cli': major
---

Options can have numbers. With `type: 'number'`, the values of an option are numbers, and a value that is not a plain decimal number, such as `1e3` or `0x10`, is an error. The values of `optionValuesOf`, `Option` and `Options` can be numbers, or `undefined` for an option that is turned off.

- `addsToDefault` adds the values of a list to its default. Without it, they replace the default.
- `hideFromConfig` marks an option that can only be typed, for a plugin that gets defaults from a config.
- `optionValuesOf` takes `defaultsOf: { cmd, options }`.
- An option that is declared as `[value]`, with a default and an implicit value, has a type that includes `undefined`.
- A flag has no `choices`.
- The help shows a default of `0` and of an empty text, cuts a long default list short, and writes a backslash of a default once.

`Command` has four type parameters, and the last is for its plugins. The type parameter for what the action returns is gone, and so is the type `ActionResult`: `execute()` and `runCli` give `unknown`.

`hidden` of an option and of a command is `hideFromHelp`, and `setHidden` is `setHideFromHelp`.
