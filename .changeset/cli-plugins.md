---
'@bemoje/cli': major
---

`Command.use` takes a plugin, a function of the command that returns it with what it added. What adds a middleware is `addMiddleware` now: write `cmd.addMiddleware(fn)` where `cmd.use(fn)` was.

What a plugin gives, it mounts with `mount(name, object)`, the second parameter that `use` hands it, of the type `Mount` of `@bemoje/cli/Mount`: that is `cmd.plugins.<name>` on that command and below it, also as `ctx.cmd.plugins`. A name that the command, one above it or one below it has is an error. `Command`, and the types of its context, actions, middleware, parse result and option settings, have a type parameter for the plugins, so a plugin that needs another does not compile without it, nor one that says its name must be free where it is taken. A generic function of any command names that parameter too.

A plugin registers for the moments, which hold for its command and the commands below it: `beforeRead`, called once before the first word is read or help is rendered, and `expand`, which makes more of the options given.

`runCli` also logs what the parsing of the command line throws, and sets the exit code, in place of rejecting. Its `argv` may be a function that makes the words to parse of those of the process.

`completion()` of `@bemoje/cli/completion`, used on the root, has Tab complete the commands, flags and choices of an app in PowerShell and bash: `app completion print <powershell|bash>` prints the script, and a menu of PowerShell shows each with its short flag and description. `app completion install` and `uninstall` put the line that loads it into the profile of the shell and take it out again, after asking (`--yes`, `--profile <file>`). An app adds to the script, and says of the command what it does, by the settings of the plugin. At a Tab `runCli` logs no error and exits with 0. `Command.createHelp()` gives the help of a command with its extensions, and `Help.optionAsShown(option)` is the option as the help says it: replace it to add what is known only then, as choices.
