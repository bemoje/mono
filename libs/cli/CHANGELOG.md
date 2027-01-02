# @bemoje/cli

## 12.0.0

### Major Changes

- 7091adf: A long flag has to be typed as it is declared. For the option `--line-numbers`, `--lineNumbers` and `--no-lineNumbers` are unknown options, and the error names the right flag: `Unknown option --lineNumbers. Did you mean --line-numbers?`. This also holds for a saved command line, and with `wholeFlags`. The names of the parsed options stay in camel case: `opts.lineNumbers`.

  New: `normalizeValue` of an option with a value changes each typed value to the form that the program uses. It also runs on the values of a value source, but not on a default or an implicit value. It runs before the `choices` are checked. What it throws is an error of the command line.

- d0575ac: `--no-<long>` turns off every flag, so the setting `negate` is gone. The help shows the flag as `--<long>`, with `(negate: --no-<long>)` after its description, but not for `--help`, `--version` and a flag with an `action`. A flag no longer gets an uppercase short flag that turns it off (`-I` for `-i, --interactive`), so that letter is free for another option, and `negatingShortOf` is gone. `--no-<long>` also turns off an option that is declared as `[value]` with an `implicitValue`. For any other option with a value it is an error.

  New:

  - `parseOptions`, `optionValuesOf`, `toArgv` and the type `ParsedOption`: parse argv as a command does, into `{ options, args, errors }`, and write it back. With `longNames`, every option is written with its long flag.
  - `ParsedInput`: the options and the arguments of a command line, as `{ options, args }`. `toArgv` takes one.
  - `transformInput` of the plugin builder that `use` passes to a plugin: it takes an `InputTransform`, which gets the `ParsedInput` that the user typed and returns the one to use. Presets work this way.

  Fixed:

  - A subcommand, and the first argument with `setFirstArgumentEndsOptions`, is found after a list that another option ended (`--ext a -v sub`), and is no longer found among the values of a list (`--ext=a sub`).
  - `--no-<flag>=value` is the error `Option --no-<flag> does not take a value`, and not an unknown option.

- daca452: Options can have numbers. With `type: 'number'`, the values of an option are numbers, and a value that is not a plain decimal number, such as `1e3` or `0x10`, is an error. The values of `optionValuesOf`, `Option` and `Options` can be numbers, or `undefined` for an option that is turned off.

  - `addsToDefault` adds the values of a list to its default. Without it, they replace the default.
  - `hideFromConfig` marks an option that can only be typed, for a plugin that gets defaults from a config.
  - `optionValuesOf` takes `defaultsOf: { cmd, options }`.
  - An option that is declared as `[value]`, with a default and an implicit value, has a type that includes `undefined`.
  - A flag has no `choices`.
  - The help shows a default of `0` and of an empty text, cuts a long default list short, and writes a backslash of a default once.

  `Command` has four type parameters, and the last is for its plugins. The type parameter for what the action returns is gone, and so is the type `ActionResult`: `execute()` and `runCli` give `unknown`.

  `hidden` of an option and of a command is `hideFromHelp`, and `setHidden` is `setHideFromHelp`.

- 58b3ec9: `Command.use` takes a plugin: a function that gets the command, adds to it, and returns it. To add a middleware, call `addMiddleware`: write `cmd.addMiddleware(fn)` in place of `cmd.use(fn)`.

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

- 07b3193: `Command` has no protected members any more: a subclass can use only what is public. 22 types are no longer exported. They were only the types of the parameters of `addOption`, `addArgument` and `addCommand`, or of what these return:

  - `OptionOptions`, `BooleanOptionOptions`, `OptionalOptionOptions`, `OptionalVariadicOptionOptions`, `RequiredOptionOptions`, `RequiredVariadicOptionOptions`
  - `ArgumentOptions`, `OptionalArgumentOptions`, `OptionalArgumentOptionsWithDefaultValue`, `OptionalVariadicArgumentOptions`, `RequiredArgumentOptions`, `RequiredVariadicArgumentOptions`
  - `ArgumentUsage`, `OptionalArgumentUsage`, `OptionalVariadicArgumentUsage`, `RequiredArgumentUsage`, `RequiredVariadicArgumentUsage`, `AllowedArgumentUsage`
  - `AllowedSubcommandName`, `SubcommandNameOf`, `InferAddOptionResult`, `InferAddedArgumentType`

  `takingCommand()` of `Help` is `effectiveCommand()`.

- c4f5369: `@bemoje/cli` reads no environment variables by itself any more, and the setting `env` of an option is gone. An option that is not typed gets its value from value sources, which plugins add with `addValueSource` of the plugin builder that `use` passes to them.

  - `defaultOf(option, cmd)` gives the value that an option has when it is not typed.
  - A list that adds to its default also gets the values of each source, also when it is typed. When a source has `replacesDefault`, its value replaces the default.

  New:

  - The plugin `env({ prefix })` of `@bemoje/cli/env` gives each option an environment variable, such as `APP_SERVE_PORT`. The help no longer shows a variable for each option: it ends with one line that gives an example, and shows `(default: from environment)` without the value.
  - `assertSourceValue` of an option refuses a value of a source. The error names the source.
  - `isConfigurable` and `findDeclaringCommand`.

  The errors, the help and what `completion install` and `uninstall` print are worded anew.

### Minor Changes

- 1655a5a: `overrideOption(name, changes)` changes how an option is shown, and its default, on one command and the commands below it. The option can be declared on the command, inherited or added by a plugin. You can change `description`, `group`, `defaultValue`, `defaultValueDescription`, `hideFromHelp` and `hideFromConfig`. Any other change is an error, and so is a name that the command has no option of. An option that is hidden can still be typed.

  `getCommandOptions`, `findOption`, `defaultOf`, the help and Tab completion use the option with the changes that hold on the command.

  New: `getDeclaredOptions` lists the options that were added to a command itself, and `isConfigurableOn(option, cmd)` says whether an option can have an environment variable, by the overrides on the command that declares it and on `cmd`.

- 85ef56e: New: `simplifyOptions(parsed, options, otherwise)` gives the fewest options that have the same effect as the typed ones. `toArgv` then writes the shortest command line that does the same. `otherwise` holds the value that each option has when it is not typed, by name: an option that is turned off is left out, unless it would be on without that.

### Patch Changes

- 81c098c: The types give an option whose long flag has capitals the name that it has in `opts`: `includePATH` for `--include-PATH`, and not `includePath`.
- 29bf147: Fixed:

  - A method `compareOptions` that replaces the one of the help is called as a method of the help, so `this` works in it.
  - An alias that another subcommand has is an error that changes nothing: `addCommand` adds no subcommand, `addAliases` adds no alias, and `setAliases` leaves the aliases as they are.
  - `addCommand` adds no subcommand when its callback throws.
  - `setHideFromHelp`, `setUnknownOptionsAsArguments` and `setFirstArgumentEndsOptions` turn their setting off when they are passed `undefined`. Without a parameter they turn it on.
  - The error for a required argument after an argument with a default says that the argument before it is required.
  - Help that truncates its lines does not cut a character in half, such as an emoji.

- 5ba4edf: The help shows the `defaultValueDescription` of an option also when the default is `false`, an empty list or not there. It sorts by English rules on every machine.
- 5d55b0a: In the help, the long flags of the options start in the same column, also for an option without a short flag. `optionTerm` of `Help` has a new second parameter for this: the options that it is listed with.
- 57d3978: In the help, the value that an option takes (`<name>`, `[regexes...]`) is dimmed, as the arguments of a subcommand are.
- Updated dependencies [b188490]
- Updated dependencies [d12cbf1]
  - @bemoje/run@0.3.1

## 11.0.0

### Major Changes

- 2769685: Breaking: with `negate: true`, a lowercase short flag now has an uppercase one that turns the flag off: `-i, -I, --[no-]interactive`. Adding another option with that letter throws, and a built-in one, as `-V` of `--version`, gives it up. New: `negatingShortOf(option)`.
- a98bc0c: Breaking: `CommandLineError.errors` is a `readonly string[]`: it takes no `push` or `sort`, and is not accepted where a `string[]` is asked. Copy it first: `[...error.errors]`.
- 0bf7a98: Breaking: the interfaces that held only data are type aliases now, with the same names and members: `Argument` and `Option` of cli, `FunctionSpyOptions` and `WrapMethodsStrategy` of fn, `WalkDirectoryOptionsWithStats` and `WalkDirectoryOptionsWithoutStats` of fs, `SearchCheckboxConfig` of prompt, `QueueReport`, `RunControl` and `TaskReport` of queue, `RexecResult` of regex, `FormatAsStringTableOptions` of table and `TemplateOptions` of template.

  Declaration merging (an `interface X {}` of your own that adds to one of them) no longer works: intersect instead, `type Mine = X & { ... }`.

### Minor Changes

- 44a83bb: `setDefaultCommand(name)` makes a subcommand the one that runs a command line that names no subcommand, and the help of the parent lists what it takes.
- 2769685: `addOption` takes `required: false` for a `<value>` or `<values...>` option: it may be left out, still needs a value when given, and the help shows it with `<value>`.

### Patch Changes

- 4324073: `runCli` logs `Unknown error occurred.` where what was thrown has no text: `null`, `undefined` and `''`. It logged `null`, `undefined` and nothing.
- fbd4493: An optional variadic option (`[values...]`) given without values no longer takes the option after it, or `--`, as its value: `-t -R` is `-t` without values and the flag `-R`.
- 2124b90: No color where `NO_COLOR` is set and not empty.
- 5b6cded: The TSDoc names no other code and holds no `@param`: what is said about a parameter is on the parameter. No behaviour changes.
- ee0f802: The examples in the TSDoc are written from files that are run before each release, so they work as shown. One whose use is obvious is gone. No behaviour changes.
- 856dad0: Output to a pipe or a file has no color. `FORCE_COLOR=1` keeps it, also where `NO_COLOR` is set.
- 4324073: Each subpath of the package is a file of its own, where every one was the whole package in one file. A bundler that is given one function now takes that function and what it uses: from `@bemoje/iter`, esbuild takes 0.9 KB for `toObject`, minified, where it took the whole package, 11 KB. In node, an import of a subpath loads only the files it needs.

  - An import of the package itself (`@bemoje/iter`) loads every one of those files, so in node it takes longer than it did, about 0.4 ms a file on Windows: 30 ms in place of 3 ms for `@bemoje/iter`, 27 in place of 14 for `@bemoje/is`. An import of a subpath takes 3 to 5 ms for either. Where start time counts, import the subpaths.
  - Code and state that functions share still load once, whichever way they are imported.
  - A subpath exports only its own name: `import { filter } from '@bemoje/iter/map'`, which worked, now fails. Import each name from its own subpath, or from the package.
  - The README lists the types of the package too.

- 6f96d2d: The README examples of `findCommand` and `wrapMethods` compile with `strict`.
- cee97c6: The README is corrected where it did not match the package.
- e0b8fea: A readonly array or record can be handed to the functions and methods that only read it, with no cast: among them `writeExcelFile`, `ensureThat`, `argvHasHelpFlag`, `formatTableForTerminal`, `hasBasename`, `hasExtname`, and the item lists of `Help`.

  `Help.styleAncestorPath` of cli leaves the array it is given as it was, where it took its last part off.

- Updated dependencies [5b6cded]
- Updated dependencies [ee0f802]
- Updated dependencies [f82b6ea]
- Updated dependencies [247df60]
- Updated dependencies [e1acfdb]
- Updated dependencies [856dad0]
- Updated dependencies [2124b90]
- Updated dependencies [d6e89f4]
- Updated dependencies [8d90fd5]
- Updated dependencies [411292a]
- Updated dependencies [1dc338e]
- Updated dependencies [e1acfdb]
- Updated dependencies [7befc01]
- Updated dependencies [ee0f802]
- Updated dependencies [4324073]
- Updated dependencies [6f96d2d]
- Updated dependencies [cee97c6]
- Updated dependencies [e0b8fea]
- Updated dependencies [4324073]
- Updated dependencies [0bf7a98]
  - @bemoje/fn@4.0.0
  - @bemoje/iter@7.0.0
  - @bemoje/node@5.1.0
  - @bemoje/object@6.0.0
  - @bemoje/string@5.0.0

## 10.0.3

### Patch Changes

- c4aaef7: An action gets one parameter per argument of its command: an optional argument that is left out is `undefined`, where the options and the context took its place. `args` of the parse result and of the context holds that `undefined` too, so its length is always the number of arguments.

  A word that names a property of every object (`constructor`, `toString`, `__proto__`) is read as any other: as a command it no longer crashes, `--__proto__` is an unknown option, and an option or a subcommand may have such a name.

- Updated dependencies [b8d2eb0]
  - @bemoje/iter@6.1.1
  - @bemoje/object@5.0.2
  - @bemoje/string@4.0.5

## 10.0.2

### Patch Changes

- Updated dependencies [9f24cde]
- Updated dependencies [4c98687]
- Updated dependencies [947dd20]
  - @bemoje/iter@6.0.0

## 10.0.1

### Patch Changes

- 60eb7ed: `filterObject`, `mapObjectKeys` and `sortKeys` are gone from `@bemoje/object`: use `filter`, `mapKeys` and `sortKeys` of `@bemoje/iter`, which take an object. `filter` with a boolean predicate gives a `Partial` of the object. The cli uses `filter`.
- Updated dependencies [d8078d8]
- Updated dependencies [60eb7ed]
- Updated dependencies [a3f5a2d]
- Updated dependencies [60eb7ed]
  - @bemoje/object@5.0.0
  - @bemoje/iter@5.0.0

## 10.0.0

### Major Changes

- 138f664: The context of any command is a plain `RunContext`, and `RunContextOf` of a command with subcommands is its context, not `never`.

  - `ctx.cmd` is the command as it is read: an `ICommand` with its subcommands typed and `renderHelp()`. Code that called another method of `Command` on it, or read `logger`, `action` or the settings of `Command`, uses the command itself or `ctx.logger`.
  - `SubCommands` holds `ICommand`s: every command is one.
  - The protected `optionsBelow()` of `Command` is removed.

### Minor Changes

- 93d14e4: The headings of the help have no colon (`Usage`, `Options`, `Arguments`, `Commands`, `Examples`), and a group is shown in start case ending in `Options` or `Commands`: `group: 'Network:'` is now `Network Options`, `setGroup('Check Commands')` stays `Check Commands`. The package depends on `@bemoje/string`.
- 2e0a5db: New type `RunContextOf`. `RunContextOf<typeof command>` is the `RunContext` of a command: its arguments, its options with those it inherits, and its subcommands, so an action handler outside the command line can take the context of its own command.

## 9.0.1

### Patch Changes

- 0857881: An internal file exports one name, the name of the file: a type or helper that another file uses has a file of its own, and one that only its file uses is no longer exported. No API changed: the index and the `exports` are as they were.
- 46039c1: The README marks the exports list as generated and overwritten.
- Updated dependencies [0857881]
- Updated dependencies [42a1b93]
- Updated dependencies [46039c1]
  - @bemoje/object@4.2.0
  - @bemoje/fn@3.1.2

## 9.0.0

### Major Changes

- 8e59a77: `helpConfiguration()` is renamed `extendHelp()`, and its callback is required. `setHelp()` is removed: replace a method of the `Help` in `extendHelp()` in place of a `Help` of your own. `setHelpSettings({ recursive: true, ... })` sets the settings of the help (`HelpSettings`), as `Help.setSettings()` does.
- 39d0f81: `command()` is removed: it returned the subcommand but left it out of the type of the parent. Use `addCommand()`, whose callback is now optional: `cli.addCommand('build').commands.build` is what `cli.command('build')` was.

### Minor Changes

- 8b5fa8f: `Command.setAction(fn, { onlyCtx: true })` gives the action the context of the run alone, in place of the arguments, the options and the context: `.setAction((ctx) => run(ctx.opts), { onlyCtx: true })`.
- 8b5fa8f: `Command.addExample(commandLine, description?)` adds an example of a command: what follows its name on the command line (`'-v in.txt'`), and what it does. The help of a command lists last, under `Examples:`, its examples and those of the visible commands below it, each after the names of the commands from the root. `ICommand` has `examples`, and `Help` has `commandExamples`, `styleExampleTerm` and `styleExampleDescription`.
- 8e59a77: `Help.truncateOrWrap`: `'truncate'` cuts a line too long for the help to fit, ending it in ` ...`, in place of wrapping it (`'wrap'`, the default). `fitToWidth()` does either.
- 8b5fa8f: `addCommand()` takes the aliases of a subcommand before its name, each before a `|`: `addCommand('s | search', ...)` is `addCommand('search', ...)` with `.addAliases('s')`. The subcommand is typed by its name, as is the type parameter `Name` of `addCommand`.
- 85bd235: `setVersion(version, { short: 'v' })` gives `--version` the short flag `-v` in place of `-V`.

### Patch Changes

- 1d43119: Every field of `Command` and `Help` has its TSDoc, written once on `ICommand` and `IHelp`, with the defaults of the settings of `Help`.
- 8b5fa8f: The settings of an optional option (`OptionalOptionOptions`) say what each does: `defaultValue` when the option is not given, `implicitValue` when it is given without a value.
- ba0166c: The help colors the name of a subcommand alone cyan, not its `[opts]` and arguments, also without a column of aliases.
- e02daab: The source is formatted anew, by the new ESLint config: arrow functions have a body in braces. Nothing changes in what the package does.
- Updated dependencies [e02daab]
  - @bemoje/fn@3.1.1
  - @bemoje/object@4.1.1

## 8.0.0

### Major Changes

- 5c794d6: `execute()` of a parse result no longer logs the errors of a command line that is not valid, nor sets the exit code of the process to 1: it rejects with a `CommandLineError`, which has the `errors`. So a command logs no error and leaves the process as it is, and what an error means is for the caller, as for a command that is called as a function or many times at once.

  `runCli(cli, { argv?, stack? })` is the new entry of a CLI: it parses the command line of the process and runs it, and logs an error (of the command line, or thrown) in red and sets the exit code to 1, without throwing or ending the process. Where an entry file ended with `cli.parseArgv().execute()`, end it with `runCli(cli)`.

### Patch Changes

- 70df8e0: Refactored by the Clean Code rules. Nothing changes for a user.
- 5fff61f: The middleware a `Command` keeps is typed by the options of the command (`Middleware<O>[]`), as `use` takes it: for a class that extends `Command`.
- 3d311d7: Option flags whose long name has a dash that is not between two words (`--a--b`, `--a-`) are an `Invalid option format` error, in place of a TypeError.

## 7.1.0

### Minor Changes

- c7e9c08: An option written `[value]` may have an `implicitValue`: given without a value (`--cwd`), it then has that one, in place of the error `Option --cwd requires a value`.
- 017fe36: An option may be written without a short flag: `addOption('--dry-run')`, `addOption('--path [p]')`. `parseOptionFlags` gives `short: undefined` for one.

### Patch Changes

- 3d43758: In the help, a line of a description that is wrapped goes on at the indent of that line, not at the start of the line.

## 7.0.0

### Major Changes

- 4cc2cb7: The run of a command is rebuilt: an option can carry an action, and a command can be extended with middleware.

  - Removed: the built-in `--debug` (`-D`), which printed the command and what was parsed. Add an option of your own where you want one.
  - Removed: `addOptionHook`, and the types `HookActionHandler`, `HookDefinition` and `HookPredicate`.
  - New: `addOption(flags, { action })`. The action of an option runs in place of the action of the command when the option is named on the command line and not negated, also when the command line is invalid, as `--help` and `--version` do. A default or an environment value does not run it. What it returns is what `execute()` gives. Its type is `OptionActionHandler`.
  - New: `cmd.use((ctx, next) => ...)` adds a middleware around the action of a command and of every command below it. Not calling `next()` ends the run. It does not run for the action of an option or an invalid command line. Work that an option switches on before the action goes in a middleware: `if (ctx.opts.clean) await clean()`.
  - `optionAction` of the parse result is `{ name, action }` of the option given whose action will run, if any. It replaces `hooks`.
  - New: `cmd.logger`, which `ctx.logger` gives: `console`, unless a logger is set on the command or on an ancestor (`setLogger`, or `cmd.logger = ...`). A logger is any object with `log`, `info`, `warn`, `error` and `debug`, the new type `ConsoleLike`. The help, the version and the errors are printed with it. It was a logger of `@bemoje/node` named by the command, and `@bemoje/cli` no longer depends on `@bemoje/node`.
  - `execute()` prints nothing of its own: the `[START]` and `[DONE]` lines are gone, so `--version` prints the version alone. To get them back: `cmd.use((ctx, next) => timer(ctx.name, () => next()))` with `timer` of `@bemoje/node`.
  - `process.exitCode` is never read, and set only to 1 after validation errors. `--help` and `--version` no longer set it to 0.
  - `path` of the parse result and of the context holds the root first (it was reversed from two levels down), and `argv` holds the words as they were written.
  - The new types `RunContext`, `Middleware`, `OptionActionHandler` and `ConsoleLike` are exported.

- fbf41a4: - A command has an action or subcommands, not both: `setAction()` on a command with subcommands throws, and so does `command()` or `addCommand()` on a command with an action.
  - No alias is generated from the name of a subcommand (`build-project` got `bp`): a command has the aliases it is given with `setAliases()` or `addAliases()`. One that is the name or an alias of a sibling is an error.
- ed62acf: - The environment variable of an option (`env`) is read when argv is parsed, not when the option is defined, and no longer rewrites the option's flags. A value comes from argv, then from the variable, then from `defaultValue`: the variable now wins over the default.
  - `setName` is removed: a command is named by the constructor or by `command()`.
  - The protected `createSubcommand` is removed. Subclassing `Command` is not supported; extend a command with middleware, options with an action and `setHelp`.
- 9530c4c: The help is made anew for each render, and its settings are inherited.

  - `renderHelp()` no longer shows the help as it was at the first render: an option, a subcommand or a setting added later is in it. The methods of `Help` compute each time.
  - `helpConfiguration(cb)` keeps the callback and calls it with the `Help` of each render, of the root first, so a setting of a parent reaches its subcommands. It used to be called once, right away.
  - New: `setHelp((cmd) => new MyHelp(cmd))` renders a command and the commands below it with a `Help` of your own.
  - `@bemoje/decorators` is no longer a dependency.

- a6b03a7: A subcommand looks up what it inherits when it is needed, so an option, a middleware or `setVersion` added to a parent after `command()` reaches it too. It used to be copied when the subcommand was created.

  - `cmd.options` now holds only the options added to that command. `getCommandOptions(cmd)`, a new export, gives these and the inherited ones, and `findOption` and the help search them.
  - `addOption` now also throws for a long name or a short flag in use by an option of a descendant.
  - `Option` has `builtin`, set on `--help` and `--version`.

- 7992897: Every export is declared in a file of its own, named as the export: a value in `src/<name>.ts`, a type in `src/types/<Name>.ts`. The index exports each one by name.

  - **Removed:** the subpath `@bemoje/cli/types`. Each of its types has a subpath of its own: `import type { ActionHandler } from '@bemoje/cli/ActionHandler'`. Importing from `@bemoje/cli` is as before.
  - **Removed:** the type `Logger`. It was the same interface as the one of `@bemoje/node`, and an export name is now unique across the packages: `import type { Logger } from '@bemoje/node/Logger'`.
  - **Removed:** the subpath `@bemoje/cli/helpers`, a second index of five functions that each have a subpath of their own (`@bemoje/cli/parseOptionFlags` and so on).

### Minor Changes

- 9cf9545: The `action` of a `Command` is public: `cmd.action` is the handler given to `setAction`, undefined for a command without one. It was protected.
- dc9033e: New: `command()` and `addCommand()` take a command that was made elsewhere (`new Command(name)`) where the callback goes, and add that one in place of a new one. It gets the name given and inherits `--help` in place of its own. It is refused when it is a subcommand already, or when an option or an alias of it is taken there.
- fbf41a4: `execute()` of a command with subcommands is typed as the results of the actions of them all, where it was `unknown`. A subcommand without an action gives `undefined`. `addOption()`, `addArgument()` and `setVersion()` after `setAction()` keep the result type.
- 543e3fc: New `findUnknownOptionIndex(cmd, argv)`: the index of the first word that reads as an option and is none of the command's (its own and those it inherits), or -1. The value of an option that takes one is skipped, and nothing after `--` is looked at. A caller can end the options there to hand the rest on to another program.
- 2087d13: New: `setFirstArgumentEndsOptions()` on a command. Its first argument, and every word after it, are arguments, as if `--` came before it, also an option that the command knows: for a command whose words go to another program as they are. `argv` of the parse result has that `--`.
- 280cefc: The help of a command starts with its summary (`setSummary`) and goes on with its description (`setDescription`), which now says only what the summary does not. A command with both printed the description alone.

  The help prints the `|` between the alias and the name of a command dimmed.

- 3a5530d: - New: `help.recursive` lists every subcommand below the command, each indented under its parent, with the path of its ancestors' aliases in the alias column (`s s | sub`).
  - With `sortSubcommands`, the commands without a group come first, then the groups by name, each sorted by name.
- 2b17460: New types `InferActionArgs` and `InferActionOptions`: the arguments and the options that the action of a command is given, from the type of the command. Each has a subpath of its own (`@bemoje/cli/InferActionArgs`).
- fbfa394: New: `setUnknownOptionsAsArguments()` on a command. The first option the command does not know, and every word after it, are arguments, as if `--` came before them: for a command that hands them on to another program. `argv` of the parse result has that `--`. Without it, such an option is an error, as before.

### Patch Changes

- Updated dependencies [7992897]
- Updated dependencies [7992897]
  - @bemoje/fn@3.1.0
  - @bemoje/object@4.1.0

## 6.0.0

### Major Changes

- 5ff342d: The package is an ES module only. The CommonJS build is gone: there is no `lib/index.cjs`, `lib/index.cjs.map` or `lib/index.d.cts` any more, and the `module` field is gone, since `main` now points to the ES module, `lib/index.js`. The package holds `lib/index.js`, its declaration file `lib/index.d.ts` and its source map `lib/index.js.map`.

  - `import` works as before, of the package and of a subpath (`@bemoje/<name>/<function>`).
  - `require()` still works on node 22.12 and later, where node loads an ES module with `require()`. On an older node, `require()` of the package fails: use `import()` there.
  - TypeScript finds the types under `"module": "nodenext"` and `"moduleResolution": "bundler"`. Under `nodenext`, a CommonJS file gets them with TypeScript 5.8 and later, the first to know that `require()` loads an ES module.
  - The package.json declares `"engines": { "node": ">=24" }`, the versions of node it is built and tested with.

- e6ca1bd: The package exports its subpaths by name, and a bundler can now leave out what a program does not use.

  - `exports` names the package itself and one subpath for each file of the lib (`@bemoje/<name>/<function>`), where it had `./*`, which took any subpath. A subpath that names no file of the lib no longer resolves: import from the package itself, or from the subpath of the file. An editor now suggests the subpaths.
  - Every subpath is still the whole package, which is built into one file. What a program gets of it is up to its bundler, and that works now: the built file no longer sets the name of each function and class with a call, which no bundler could remove. A program that imported one function got about 90% of the lib, with esbuild and with rollup. Now it gets that function and what it uses: a few percent of a lib of plain functions (`@bemoje/array`, `@bemoje/iter`, `@bemoje/object`, `@bemoje/string`). A lib that sets up its classes when it loads (`@bemoje/cli`, `@bemoje/decorators`, `@bemoje/map`, `@bemoje/terminal`) is still kept nearly whole.

### Minor Changes

- 6fbd64a: New helpers `getCommandAndSiblings` and `getCommandSiblings`: the subcommands of a command's parent, with and without the command itself.

  A subcommand whose initials are taken by a sibling now gets no generated alias. It used to get one of the first two letters of each word (`bundle` got `bu` beside `build`). To give it an alias, use `.setAliases()` or `.addAliases()`.

  The error of `addAliases` for an alias that a sibling command has now names the command and the sibling, and lists the aliases of every sibling.

- 7f1d2ce: The other `@bemoje` packages that this one uses are now its dependencies, installed beside it, where it carried a copy of each of them in its own files. A class or function of one of them is then one and the same wherever several `@bemoje` packages are installed together, and a fix in one of them reaches this package without a new release of it. What the package exports is unchanged.

### Patch Changes

- 0219a3a: Imports only the functions it uses from the libs that are bundled into it. Nothing changes in how it is used.
- e37121c: A subcommand with a name of one word and at most three characters (`ts`, `ws`, `add`) no longer gets a generated alias. The alias saved a letter or two, and took that letter from a longer command: `ts` took `t`, so `typecheck` got `ty`. To keep an alias on such a command, give it one with `.setAliases()`.

  `addArgument` now throws on a command that has subcommands, as `command` and `addCommand` already did on a command that has arguments: a word after the command's name could otherwise be a subcommand or an argument. Adding a subcommand to a command with arguments is now also an error in the types. Options and an action on a command with subcommands work as before.

  The help lists the aliases of the subcommands in a column of their own, so the names line up also for a subcommand without an alias. When no subcommand has an alias there is no such column.

- 6fbd64a: Imports single functions and types from the packages it depends on (`es-toolkit/predicate/isFunction`, `@bemoje/types/Any`) instead of the whole package. Nothing changes in how it is used.
- e86fa8e: The list of exports in the README is whole: a summary with a parenthesis or an `@` in it is no longer cut short, and each export is described from its own file.
- 17282fc: Rebuilt with the current versions of the libraries that are bundled into it.
- Updated dependencies [4efdf62]
- Updated dependencies [6804cf8]
- Updated dependencies [7f1d2ce]
- Updated dependencies [5ff342d]
- Updated dependencies [6fbd64a]
- Updated dependencies [e6ca1bd]
- Updated dependencies [0845d4f]
- Updated dependencies [84bfbf6]
- Updated dependencies [e86fa8e]
- Updated dependencies [17282fc]
  - @bemoje/fn@3.0.0
  - @bemoje/decorators@3.0.0
  - @bemoje/node@3.0.0
  - @bemoje/object@4.0.0

## 5.1.0

### Minor Changes

- 3dfecf8: The dependencies are upgraded to their latest versions, some of them by a major version, and that raises what the package needs:

  - `@bemoje/cli`, `@bemoje/date` and `@bemoje/decorators` use `enhanced-ms` 5, which is an ES module only. Loaded with `import` nothing changes. Loaded with `require()`, the package now needs Node 22.12 or newer, the first version in which `require()` loads an ES module.
  - `@bemoje/monorepo` uses `typescript` 6 (it was 5), `glob` 15 and `upath` 3.

  No change in the API. A duration that cannot be parsed, given to `lazyProp`, `memoizeSync` or `memoizeAsync`, counts as 0 as before.

### Patch Changes

- 3dfecf8: Internal refactoring only, for the rules of a newer `eslint-plugin-unicorn`: an `if`/`else` that only picks one of two values is written as a conditional expression. No change in behaviour or in the API.

## 5.0.3

### Patch Changes

- 551acf1: The package now includes source maps (`index.js.map` and `index.cjs.map`) that hold the TypeScript source. A debugger shows that source, and with `node --enable-source-maps` the stack trace of an error names the line in it.

## 5.0.2

### Patch Changes

- deps
- ebad3dd: Use local workspace map dep

## 5.0.1

### Patch Changes

- fix build pipeline
- d7a97e3: Rebuilt with the current versions of the libraries that are bundled into it. Its own code changed in style at most: no change in its own behaviour or API.

## 5.0.0

### Major Changes

- An option written with `<value>` is required at run time, as its type (`string`, never undefined) always said: when it is not given and has no default value and no environment value, `parseArgv()` reports `Missing option -o, --output <dir>` in `errors`. In 4.0.1 it was left out of `opts` with no error. Give such an option a default, or write it `[value]`, if it may be left out. The same holds for `<values...>`.
- An option that takes a value, given without one (at the end of argv, or followed by another option or by `--`), is a validation error naming it (`Option --output requires a value`). In 4.0.1 it became `true`, or it took the next option as its value (`--output -f` gave `output: '-f'`, and `-f` was lost). A value that starts with `-` is still taken when it is a negative number or a lone `-`, and any value can be given as `--output=-f`. An optional variadic option (`[values...]`) may still be given without values and is then `[]`.
- `--no-<name>` of an option that takes a value is a validation error; in 4.0.1 it set the option to `false`, which its type does not allow. A boolean flag given a value with `=` (`--force=yes`) is a validation error; in 4.0.1 it became the string `'yes'`.
- Positional words that no argument takes are validation errors (``Unexpected argument `b` ``), and on a command with subcommands an unknown name is ``Unknown command `bild` ``. In 4.0.1 they were dropped without a word, so a mistyped subcommand ran the parent.
- `setAction` returns the command typed with what the action returns (a fourth type parameter, `R`), no longer `this`: a subclass that chained its own methods after `setAction` loses their type there. `execute()` of the parse result is typed with the action's result, where it was `Promise<void>`.
- A required option declared with `env` (`-t, --token <value>` with `{ env: 'TOKEN' }`) is typed `string`. In 4.0.1 such a call fell through to the boolean overload and typed a key like `"token<value>"?: boolean`.
- An optional variadic option (`-e, --exclude [patterns...]`) is typed `string[]`, as it is at run time. In 4.0.1 it was typed `string | undefined`.
- Constructing a command no longer replaces `console.debug` for the whole process. The published 4.0.1 did not do that either: the override came in after it and was never released; it is noted here because the unreleased code had it.

### Minor Changes

- An action may return a value, and `execute()` of the parse result gives it back with its type inferred from the action (`ActionHandler` and `ParseArgvResult` have a type parameter for it; a command with subcommands gives `unknown`). When a hook such as `--help` or a validation error stops before the action, `execute()` gives `undefined`. Before, an action had to return `void` and `execute()` gave nothing.
- An option of the user's may take the long name of a built-in (`--help`, `--debug`, `--version`): it replaces the built-in and its hook, and its type replaces the built-in's (`-l, --debug <level>` makes `opts.debug` a `string`). An option of the user's may also take a built-in's short flag (`-h, --host <addr>`): the built-in then keeps only its long name (`--help`). Both threw in 4.0.1. `setVersion` adds `--version` without `-V` when `-V` is taken.
- A subcommand may come after options of its parent (`git -v clone url`); in 4.0.1 it had to be the first word.
- The debug hook (`-D`) prints through the logger of the run (`[DEBUG]` lines), with the command at depth 3.

### Patch Changes

- The published package lists every package its built files import: `humanize-duration` and `memoizee`, which come in with bundled workspace libraries, were missing from the dependencies of 4.0.1, so a fresh install did not load.
- `--kebab-name=value` works like `--kebab-name value`; it was reported as an unknown option. `-s=value` gives `value`, not `=value`.
- A variadic option given more than once keeps the values of every time (`-i a -i b` gives `['a', 'b']`, not `['b']`).
- A positional word after a variadic option's values is no longer taken from the wrong place when an earlier positional has the same text (`a b -i x a` gave the arguments `b, a`).
- Words after `--` are left as they are; an option-like one such as `--output-dir` was renamed to `--outputDir`.
- An unknown short flag is reported as given (`Unknown option -z`, not `--z`).
- `addOptionHook` for an option the command does not have throws an error naming it, not a `TypeError`.

## 4.0.0

### Major Changes

- e3937a4: This is the initial major release batch for the @bemoje/mono workspace.
  - **Build & CI Overhaul:** Introduced hash-based build caching, updated Turbo configurations, integrated Publint / @arethetypeswrong/cli into the build pipeline, and refined test-coverage workflows.
  - **CLI Framework:** Major refactoring of `@mono/cli` providing unified API, robust hooks, validation, and subcommands. Updated `devkit` inner CLI to utilize the new toolset.
  - **Utilities & Libraries Update:** Migrated several utilities to `es-toolkit`, expanded typescript utilities (`AllKeys`, `CommonKeys`), added new async dependency queues, and expanded `@mono/monorepo` functionality.
  - **Code Quality:** Enforced stricter ESLint configurations, introduced `eslint-plugin-unicorn`, configured import splitting rules, and added pre-commit hooks via `lint-staged`.
  - **Apps:** Major updates to `linkedin-resume` introducing Markdown resume generation formats and interactive login flows. Implemented interactive clack prompts in `pkg-runner`.
