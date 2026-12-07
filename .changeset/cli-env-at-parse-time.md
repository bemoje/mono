---
'@bemoje/cli': major
---

- The environment variable of an option (`env`) is read when argv is parsed, not when the option is defined, and no longer rewrites the option's flags. A value comes from argv, then from the variable, then from `defaultValue`: the variable now wins over the default.
- `setName` is removed: a command is named by the constructor or by `command()`.
- The protected `createSubcommand` is removed. Subclassing `Command` is not supported; extend a command with middleware, options with an action and `setHelp`.
