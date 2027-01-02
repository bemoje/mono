---
'@bemoje/cli': major
---

`Command.use` takes a plugin, a function of the command that returns it with what it added. What adds a middleware is `addMiddleware` now: write `cmd.addMiddleware(fn)` where `cmd.use(fn)` was.

`use` hands the plugin a second parameter, the plugin builder, of the type `PluginBuilder` of `@bemoje/cli/PluginBuilder`. Its `mount(name, api)` offers an object to other code: that is `cmd.plugins.<name>` on that command and below it, also as `ctx.cmd.plugins`. A name that the command, one above it or one below it has is an error. `Command`, and the types of its context, actions, middleware, parse result and option settings, have a type parameter for the plugins, so a plugin that needs another does not compile without it, nor one that says its name must be free where it is taken. A generic function of any command names that parameter too.

The plugin builder has more. Three callbacks each run once for the whole app, in this order, before the first command line is parsed or help is rendered: `onSetup` adds commands, `onCommandsAdded` adds options to the commands of others, and `onReady` reads or checks the finished app. `transformInput` changes the options and arguments that the user typed before they are checked, and `addValueSource` looks up the options that the user did not type.

`runCli` also logs what the parsing of the command line throws, and sets the exit code, in place of rejecting. Its `argv` may be a function that makes the words to parse of those of the process.

`completion()` of `@bemoje/cli/completion`, used on the root, has Tab complete the commands, flags and choices of an app in PowerShell and bash: `app completion print <powershell|bash>` prints the script, and a menu of PowerShell shows each with its short flag and description. `app completion install` and `uninstall` put the line that loads it into the profile of the shell and take it out again, after asking (`--yes`, `--profile <file>`). An app adds to the script, and says of the command what it does, by the settings of the plugin. At a Tab `runCli` logs no error and exits with 0. `Command.createHelp()` gives the help of a command with its extensions, and `Help.optionAsShown(option)` is the option as the help says it: replace it to add what is known only then, as choices.
