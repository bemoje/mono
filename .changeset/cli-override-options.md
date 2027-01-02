---
'@bemoje/cli': minor
---

`overrideOption(name, changes)` changes how an option is shown, and its default, on one command and the commands below it. The option can be declared on the command, inherited or added by a plugin. You can change `description`, `group`, `defaultValue`, `defaultValueDescription`, `hideFromHelp` and `hideFromConfig`. Any other change is an error, and so is a name that the command has no option of. An option that is hidden can still be typed.

`getCommandOptions`, `findOption`, `defaultOf`, the help and Tab completion use the option with the changes that hold on the command.

New: `getDeclaredOptions` lists the options that were added to a command itself, and `isConfigurableOn(option, cmd)` says whether an option can have an environment variable, by the overrides on the command that declares it and on `cmd`.
