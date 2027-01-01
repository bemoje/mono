---
'@bemoje/cli': minor
---

`overrideOption(name, changes)` changes how an option that a command has, its own, an inherited one or one of a plugin, is shown and defaulted on that command and below it: `description`, `group`, `defaultValue`, `defaultValueDescription`, `hideFromHelp` and `hideFromConfig`. `getCommandOptions`, `findOption`, `defaultOf`, the help and Tab completion give the option as it holds on the command; a hidden option is still read. Anything else to change, and a name the command has no option of, is an error. New: `getOwnOptions`, and `isConfigurableOn(option, cmd)`, which says whether an option may be set for good, as by a config, on the command that declared it and on this one. The callback of `Command.expand` also gets the command that takes the command line.
