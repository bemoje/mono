---
'@bemoje/cli': major
---

`Command.use` takes a plugin: a function that gets the command, adds to it, and returns it. To add a middleware, call `addMiddleware`: write `cmd.addMiddleware(fn)` in place of `cmd.use(fn)`.

`use` passes the plugin a second parameter, the plugin builder, whose type is `PluginBuilder` of `@bemoje/cli/PluginBuilder`. It is for what only a plugin does:

- `mount(name, api)` offers an object to other code. The object is `cmd.plugins.<name>` on that command and the commands below it, and `ctx.cmd.plugins.<name>` in an action. A name that the command, or a command above or below it, already has is an error.
- `onSetup`, `onCommandsAdded` and `onReady` each take a callback that runs once for the whole app, in this order, before the first command line is parsed or the first help is rendered. Add commands in `onSetup`, add options to the commands of others in `onCommandsAdded`, and read or check the finished app in `onReady`.
- `transformInput` changes the options and the arguments that the user typed, before they are checked.
- `addValueSource` adds a place to look up the options that the user did not type.

`Command` has a type parameter for its plugins, and so have the types of its context, actions, middleware, parse result and option settings. A plugin that needs another plugin does not compile without it, and a plugin whose type says that its name must be free does not compile where the name is taken. A generic function that takes any command has to name that type parameter too.

`runCli` also logs what the parsing of the command line throws, and then sets the exit code. It no longer rejects. Its `argv` can be a function that changes the command line of the process.

New: the plugin `completion()` of `@bemoje/cli/completion` completes commands, flags and choices at Tab, in PowerShell and bash. Use it on the root.

- `app completion install <shell>` adds a line that loads the completion to the profile of the shell, and `app completion uninstall <shell>` takes it out. Both ask first, and have the options `--yes` and `--profile <file>`.
- `app completion print <shell>` prints the script.
- A menu of PowerShell shows each flag with its short flag and its description.
- The settings of the plugin add to the script, and describe the command `completion`.
- At a Tab, `runCli` logs no error and exits with 0.

New: `Command.createHelp()` gives the object that renders the help of a command, with its extensions. `Help.optionAsShown(option)` gives the option that the help describes: replace it to add what is only known when the app runs, such as choices.
