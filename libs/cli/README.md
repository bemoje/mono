# @bemoje/cli

Build command-line apps with subcommands, typed arguments and options, and generated help. Parsing a command line runs nothing: you decide when the command runs.

[![TypeScript](https://img.shields.io/badge/TypeScript-6-blue)](https://www.typescriptlang.org/) [![Module](https://img.shields.io/badge/Module-ESM-yellow)](https://nodejs.org/api/esm.html)

```ts
import { Command, runCli } from '@bemoje/cli'

const cli = new Command('greet')
  .addArgument('<name>')
  .addOption('-l, --loud', { description: 'Shout the greeting.' })
  .setAction((name, opts) => {
    console.log(opts.loud ? `HELLO ${name.toUpperCase()}` : `Hello ${name}`)
  })

await runCli(cli)
```

`greet Ann --loud` prints `HELLO ANN`, and `greet --help` prints the help. The types come from the declarations: `name` is a `string`, and `opts.loud` is a `boolean | undefined`.

## Exports

<!-- EXPORTS_START generated, overwritten -->

- [**Command**](./src/Command.ts): A command of a CLI app, with its arguments, its options, its subcommands and the function that it runs. The command that you create yourself is the root of the app.
- [**CommandLineError**](./src/CommandLineError.ts): The error of a command line that is not valid, such as one with an unknown option or without a required argument. Executing the `ParseArgvResult` of such a command line rejects with it.
- [**Help**](./src/Help.ts): Renders the help text of a command. To change how the help looks, change its settings or replace its methods in the callback that extends the help of a `Command`.
- [**completion**](./src/completion.ts): The plugin that completes commands, options and choices when the user presses Tab in PowerShell or bash. Use it on the root of the app.
- [**defaultOf**](./src/defaultOf.ts): Get the value that an option has on a command when the user does not type it: the value of a value source, or else the default of the option. The result also says which sources the value is from.
- [**env**](./src/env.ts): The plugin that gives each option an environment variable, which sets the option when the user does not type it.
- [**findCommand**](./src/findCommand.ts): Find a subcommand of a command by its name or by one of its aliases. Commands further down are not searched.
- [**findDeclaringCommand**](./src/findDeclaringCommand.ts): Find the command that an option of a command was added to: the command itself, or else the nearest command above it that declares an option with that long flag.
- [**findOption**](./src/findOption.ts): Find an option that a command has, declared or inherited, by its name or one of its flags: `'dryRun'`, `'--dry-run'` or `'-d'`.
- [**findUnknownOptionIndex**](./src/findUnknownOptionIndex.ts): Find the first option in `argv` that a command does not know, and get its index. The index is -1 when there is no such option before `--`.
- [**getCommandAncestors**](./src/getCommandAncestors.ts): List the commands above a command, its parent first and the root last.
- [**getCommandAndAncestors**](./src/getCommandAndAncestors.ts): List a command and the commands above it, the command itself first and the root last.
- [**getCommandAndSiblings**](./src/getCommandAndSiblings.ts): List the subcommands of the parent of a command, which include the command itself. For the root, the list has only the root.
- [**getCommandOptions**](./src/getCommandOptions.ts): List the options that a command has: those that it declares and those that it inherits, as its command line is parsed with them. The options of the root come first.
- [**getCommandSiblings**](./src/getCommandSiblings.ts): List the other subcommands of the parent of a command. The list is empty for the root.
- [**getDeclaredOptions**](./src/getDeclaredOptions.ts): List the options that were added to a command itself, without the options that it inherits. Each has the changes that were made by overrides on the command or on a command above it.
- [**isConfigurable**](./src/isConfigurable.ts): Whether an option can be set in a config file or in a preset, and not only be typed. A built-in option, an option with an action and an option that is hidden from the config cannot.
- [**isConfigurableOn**](./src/isConfigurableOn.ts): Whether an option can have an environment variable on a command. It has to be configurable on two commands, with the overrides of each: on the command itself, and on the command that declares the option, whose name is in the variable.
- [**optionValuesOf**](./src/optionValuesOf.ts): Get the value of each parsed option, by the name of the option.
- [**parseOptionFlags**](./src/parseOptionFlags.ts): Split the declaration of an option, such as `-o, --out-dir <path>`, into its short flag, its long flag, its name in camel case and the name of its value.
- [**parseOptions**](./src/parseOptions.ts): Parse options and arguments without running a command, such as a command line that is saved or that is still being typed.
- [**runCli**](./src/runCli.ts): Run an app from its entry file: parse the command line of the process, run the command, and log an error. It gives back what the action of the command returned.
- [**simplifyOptions**](./src/simplifyOptions.ts): Get the fewest options that have the same effect as the ones that were typed, such as to show a command line again or to save it.
- [**toArgv**](./src/toArgv.ts): Write options and arguments as argv, which is the opposite of `parseOptions`. Use it to save a command line, or to hand it to another program.

Types:

- [**ActionHandler**](./src/types/ActionHandler.ts): The function that a command runs. It gets the arguments in the order they were declared, then the options, then the `RunContext`.
- [**Argument**](./src/types/Argument.ts): One argument that a command declares: a value that is typed without a flag, such as the file in `cat notes.txt`.
- [**Arguments**](./src/types/Arguments.ts): The values that a command gets for its arguments, in the order they were declared. An argument that was not typed and has no default is undefined.
- [**CompletionApi**](./src/types/CompletionApi.ts): What the `completion` plugin offers to other code: the candidates at the cursor, and the script of each shell.
- [**CompletionCandidate**](./src/types/CompletionCandidate.ts): One suggestion at the cursor: the text that goes on the command line, and what the shell says about it.
- [**CompletionSettings**](./src/types/CompletionSettings.ts): The settings of the `completion` plugin. All of them may be left out.
- [**CompletionShell**](./src/types/CompletionShell.ts): A shell that the `completion` plugin supports. `'powershell'` is both PowerShell 7 and Windows PowerShell 5.1.
- [**ConsoleLike**](./src/types/ConsoleLike.ts): What a command can log with: `console`, or a logger with the same methods.
- [**EnvApi**](./src/types/EnvApi.ts): What the `env` plugin offers to other code: the environment variable of each option.
- [**Example**](./src/types/Example.ts): An example for the help of a command: a command line, and what it does.
- [**HelpSettings**](./src/types/HelpSettings.ts): The settings that the help of a command can be given, such as its width. They are the properties of `IHelp` that are not methods. A setting that is left out keeps its value.
- [**ICommand**](./src/types/ICommand.ts): Any command, without the types of its own arguments, options and action. Use it as the parameter type of a function that works on every command.
- [**IHelp**](./src/types/IHelp.ts): The settings and methods that render the help text of a command. To change how help looks, set or replace them in the callback that extends the help of a `Command`.
- [**InferActionArgs**](./src/types/InferActionArgs.ts): Gets the types of the arguments of a command. Use it to write the action of the command apart from the command.
- [**InferActionOptions**](./src/types/InferActionOptions.ts): Gets the types of the options of a command. Use it to write the action of the command apart from the command.
- [**InputTransform**](./src/types/InputTransform.ts): Changes what the user typed, before it is checked. A plugin adds one with its `PluginBuilder`, for example to let one option stand for others.
- [**Middleware**](./src/types/Middleware.ts): Code that runs around the action of a command, such as timing, or setup and cleanup.
- [**Option**](./src/types/Option.ts): One option that a command declares, such as `-o, --output <path>`.
- [**OptionActionHandler**](./src/types/OptionActionHandler.ts): The function that an option runs in place of the action of the command, as `--help` does. It gets the `RunContext`, which holds the errors when the command line has any.
- [**OptionChanges**](./src/types/OptionChanges.ts): What a command may change about an option that it has: how the help shows it, its default, and whether it can be configured. A property that is left out stays as it is. How the option is parsed cannot change.
- [**OptionDefault**](./src/types/OptionDefault.ts): The value that an option has when the user does not type it, and where that value is from. `defaultOf` gives it.
- [**OptionOverride**](./src/types/OptionOverride.ts): One change that a command makes to an option it has. It applies to the commands below it too.
- [**OptionUsage**](./src/types/OptionUsage.ts): How an option is declared: `-v, --verbose`, `-o, --output <path>`. The short flag may be left out.
- [**OptionValueOf**](./src/types/OptionValueOf.ts): The type of one value of an option: a number for the type `'number'`, and else a string.
- [**OptionValueType**](./src/types/OptionValueType.ts): The types that an option with a value can be declared with. For `'number'`, the typed text is converted to a number.
- [**Options**](./src/types/Options.ts): The values that a command gets for its options, by the name of each option in camel case. An option without a value is undefined.
- [**ParseArgvResult**](./src/types/ParseArgvResult.ts): A parsed command line: the command that it is for, the values, the errors, and a function that runs the command. Nothing has run yet.
- [**ParsedInput**](./src/types/ParsedInput.ts): What the user typed after the name of a command, parsed: the options and the arguments. `parseOptions` gives it, and `toArgv` writes it back as argv.
- [**ParsedOption**](./src/types/ParsedOption.ts): One option that the user typed, matched to the option that the command declares.
- [**PluginApis**](./src/types/PluginApis.ts): What the plugins of a command offer to other code: one object for each plugin, by its name. A plugin puts it there with its `PluginBuilder`.
- [**PluginBuilder**](./src/types/PluginBuilder.ts): What only a plugin can do: offer an object to other code, wait until the app has declared its commands and options, change the options and the arguments that the user typed, and look up the options that the user did not type. A plugin gets it as its second parameter, beside the command that uses the plugin.
- [**RunContext**](./src/types/RunContext.ts): What an action gets to know about its run: the command, the values of its arguments and options, and a logger. A middleware and the action of an option get it too.
- [**RunContextOf**](./src/types/RunContextOf.ts): Gets the type of the `RunContext` of one command. Use it for a function that the action of the command calls with its context.
- [**SubCommands**](./src/types/SubCommands.ts): The subcommands of a command, by name. Any command fits, whatever the types of its arguments and options.
- [**ValueSource**](./src/types/ValueSource.ts): A place to look up the value of an option that the user did not type, such as the environment or a config file. A plugin adds one with its `PluginBuilder`.

<!-- EXPORTS_END -->

## Installation

```bash
npm install @bemoje/cli
```

## Features

- **Types from your declarations** - The types of the arguments and the options follow each `.addArgument()` and `.addOption()` in the chain, and the action gets them.
- **Subcommands** - Commands nest to any depth. A subcommand inherits the options, the middleware, the logger and the help settings of the commands above it, also when they are added later.
- **Help** - The help is made from the declarations, with colors, groups and wrapped lines. Its settings and every part of it can be changed.
- **`--help` and `--version`** - A root command has `--help`, and `setVersion()` adds `--version`. An option of your own can replace each of them, or take its short flag.
- **Parsing runs nothing** - `parseArgv()` returns a result with the values and the errors. The command runs when you call `execute()` on the result.
- **Errors** - A missing argument or option, a missing value, an unknown option or subcommand, an argument too many and a value that is not among the choices are each an error on the result.
- **Lists, choices and numbers** - An argument or an option can take a list (`...`) or only some values (`choices`), and an option can take numbers (`type: 'number'`).
- **Turning an option off** - `--no-<long>` turns off a flag, and an option with an implicit value.
- **Options with an action** - An option can run an action of its own in place of the command, as `--help` does.
- **Middleware** - Code can run around the action of a command and of every command below it, for timing, for setup and cleanup, or to stop the command.
- **Plugins** - `use` adds a feature to a command together with its types. The lib has one for environment variables and one for Tab completion in PowerShell and bash.
- **Command lines as data** - `parseOptions`, `optionValuesOf` and `toArgv` parse a command line without a command, and write one.

## Usage

These words are used for a command line, such as `app build src --out dist --watch`:

- **argv** is the list of items typed after the name of the program: `build`, `src`, `--out`, `dist`, `--watch`.
- An **option** is typed with a **flag**, which starts with a dash: `--out dist`, or `-o dist` with its short flag. An option that takes no value is typed as a flag alone, so it is called a flag too: `--watch`.
- An **argument** is a value that is typed without a flag: `src`.

### Basic Command

```ts
import { Command } from '@bemoje/cli'

const cli = new Command('greet')
  .setDescription('Greet someone')
  .addArgument('<name>')
  .addOption('-l, --loud', { description: 'Shout the greeting' })
  .setAction((name, opts) => {
    const msg = `Hello, ${name}!`
    console.log(opts.loud ? msg.toUpperCase() : msg)
  })

await cli.parseArgv().execute()
```

### Arguments

An argument is required (`<name>`) or may be left out (`[name]`). With dots, it takes a list (`<name...>`, `[name...]`).

```ts
const cmd = new Command('copy')
  .addArgument('<source>') // required string
  .addArgument('[destination]', { defaultValue: '.' }) // optional with default
  .setAction((source, destination, opts) => {
    console.log(`Copying ${source} to ${destination}`)
  })

cmd.parseArgv(['file.txt'])
// args: ['file.txt', '.']
```

**An argument with dots** takes every argument that is left, as a list:

```ts
const cmd = new Command('concat').addArgument('<files...>').setAction((files, opts) => {
  // files is string[]
  console.log(`Concatenating: ${files.join(', ')}`)
})

cmd.parseArgv(['a.txt', 'b.txt', 'c.txt'])
// args: [['a.txt', 'b.txt', 'c.txt']]
```

**Choices** say which values are allowed:

```ts
const cmd = new Command('deploy').addArgument('<env>', { choices: ['dev', 'staging', 'prod'] })
```

**What goes together** is checked by the types, and again when the app runs:

- A required argument comes before every argument that may be left out.
- Only the last argument takes a list.
- A command has arguments or subcommands, not both. Otherwise nothing would tell whether an item after the name of the command is a subcommand or an argument.

The action always gets one parameter for each argument. An argument that was not typed is its default, or else `undefined`, or else an empty list for an argument with dots.

### Options

An option is declared by its flags and what it takes: `-o, --output <dir>`. The short flag may be left out: `--output <dir>`.

| Declared as            | The option                                                                          |
| ---------------------- | ----------------------------------------------------------------------------------- |
| `-v, --verbose`        | is a flag, which takes no value                                                     |
| `-o, --output <dir>`   | is required, unless it has `required: false`                                        |
| `-o, --output [dir]`   | may be left out                                                                     |
| `-e, --ext <names...>` | is required, unless it has `required: false`, and takes a list of one value or more |
| `-e, --ext [names...]` | may be left out, and takes a list of any number of values                           |

A required option is an error when it is not typed and has no `defaultValue` and no value from a value source: `Missing option -o, --output <dir>`.

```ts
const cmd = new Command('build')
  .addOption('-o, --output <dir>', { description: 'Output directory' }) // required string
  .addOption('-m, --minify', { description: 'Minify output' }) // boolean flag
  .addOption('-w, --watch [mode]', { description: 'Watch mode', defaultValue: 'poll' }) // optional string with default
  .setAction((opts) => {
    console.log(opts.output) // string
    console.log(opts.minify) // boolean | undefined
    console.log(opts.watch) // string
  })
```

**A value** is typed as `--output dist`, `--output=dist`, `-o dist`, `-odist` or `-o=dist`. A negative number and a lone `-` are values. Any other value that starts with a dash needs the `=`: `--output=-x`.

An option that is typed without its value is the error `Option --output requires a value`. There are two exceptions:

- An option `[dir]` with an `implicitValue` then has that value. With `.addOption('-c, --cwd [dir]', { implicitValue: '.' })`, `--cwd` alone is `.`.
- An option `[names...]` is then an empty list. This is how a user clears its `defaultValue`.

**A list** has the values up to the next option or `--`. When the option is typed more than once, the list has the values of every time.

```ts
const cmd = new Command('lint')
  .addOption('-i, --include <patterns...>', { description: 'Include globs' }) // required: string[]
  .addOption('-e, --exclude [patterns...]', { description: 'Exclude globs', defaultValue: ['node_modules'] })

cmd.parseArgv(['-i', 'src', 'lib', '-e', 'test'])
// opts.include: ['src', 'lib']
// opts.exclude: ['test']
```

**A list that adds to its default** has `addsToDefault`. What is typed comes after the default, and no value is there twice. Without it, what is typed replaces the default. The help says `adds to the default`.

```ts
const cmd = new Command('scan').addOption('-i, --ignore [globs...]', {
  addsToDefault: true,
  defaultValue: ['.git'],
})

cmd.parseArgv(['-i', 'tmp', '.git']).opts.ignore // ['.git', 'tmp']
```

**Numbers** come from `type: 'number'`. The values, the `defaultValue`, the `implicitValue` and the `choices` of the option are then numbers.

```ts
const cmd = new Command('serve').addOption('-p, --port [n]', { type: 'number', defaultValue: 8080 })

cmd.parseArgv(['--port', '3000']).opts.port // number: 3000
```

Only a plain decimal number is allowed, such as `12`, `-3` and `0.5`. Anything else is an error, such as `1e3`, `0x10`, `.5` and `+1`. Check in the action whether a number is whole or in range.

**Choices** say which values are allowed:

```ts
const cmd = new Command('format').addOption('-f, --format <type>', {
  description: 'Output format',
  choices: ['json', 'xml', 'yaml'],
})
```

**Normalized values** have the form that the program uses. `normalizeValue` changes each typed value, and each value of a value source, before the `choices` are checked. It does not change a `defaultValue` or an `implicitValue`.

```ts
const cmd = new Command('find').addOption('-e, --ext [exts...]', {
  normalizeValue: (ext) => (ext.startsWith('.') ? ext : `.${ext}`),
})

cmd.parseArgv(['-e', 'ts', '.md'])
// opts.ext: ['.ts', '.md']
```

A command line that is saved and parsed again is normalized again, so `normalizeValue` must leave its own result as it is. What it throws is an error of the command line. An option with numbers cannot have it.

**Turn an option off** with `--no-<long>`. It works for a flag, and for an option `[value]` that has an `implicitValue`. The option then has no value, not even its default or the value of a value source. When an option is typed more than once, the last one wins.

```ts
const cmd = new Command('build')
  .addOption('-c, --color', { description: 'Color the output.' })
  // help: -c, --color  Color the output. (negate: --no-color)
  .addOption('--open [editor]', { implicitValue: 'code', defaultValue: 'vim' })

cmd.parseArgv(['--color', '--no-color', '--no-open'])
// opts: { color: false }
```

Any other option with a value cannot be turned off, and `--no-<long>` is then an error. So is `--color=false`, as a flag takes no value. The help shows the `--no-` flag of an option, but not for `--help`, `--version` and an option with an `action`.

**The name in `opts`** is the long flag in camel case. On the command line, only the long flag itself is known: `--outputDir` is an unknown option, and the error says `Did you mean --output-dir?`.

```ts
const cmd = new Command('build').addOption('-o, --output-dir <path>', { description: 'Output directory' })

cmd.parseArgv(['--output-dir', '/tmp'])
// opts.outputDir: '/tmp'
```

**Hide an option** from the help and from Tab completion with `hideFromHelp: true`. A command is hidden with `setHideFromHelp()`. Both can still be typed.

```ts
const cmd = new Command('tool').addOption('-x, --experimental', {
  description: 'Experimental feature',
  hideFromHelp: true,
})
```

An option with `hideFromConfig: true` can only be typed: it has no environment variable, and no place in the config file of an app that has one.

**Group options** in the help by `group`. The heading is the group in start case, followed by "Options": "Network Options". `setGroup` does the same for a command: "Build Commands".

```ts
const cmd = new Command('server')
  .addOption('-p, --port <n>', { description: 'Port number', group: 'Network' })
  .addOption('-H, --host [addr]', { description: 'Host address', group: 'Network' })
  .addOption('-v, --verbose', { description: 'Verbose logging', group: 'Logging' })
```

### Value sources

A value source is a place to look up an option that the user did not type, such as the environment or a config file. A [plugin](#plugins) adds one to a command, and it is used for the commands below it too. For a source of your own, write the plugin where you use it:

```ts
const fromFile: Record<string, string> = { region: 'eu' }

const cmd = new Command('deploy')
  .use((cmd, pluginBuilder) => {
    pluginBuilder.addValueSource({ name: 'file', valueFor: (option) => fromFile[option.name] })
    return cmd
  })
  .addOption('--region <name>', { defaultValue: 'us' })

cmd.parseArgv([]).opts.region // 'eu'
```

- What is typed wins over every source, and a source wins over the `defaultValue`. The sources of the root are asked first, and the sources of one command in the order they were added. The first that has a value wins.
- A list that [adds to its default](#options) has the values of all of them: first the `defaultValue`, then the sources, the one that was asked last first, and then what is typed. When a source with `replacesDefault` has a value, the `defaultValue` and the sources after it are left out.
- `valueFor(option, cmd)` returns a value of the type of the option, or `undefined`. The value is normalized and checked as a typed one is. When it is not valid, or when `valueFor` throws, the command line has an error that names the option and the source.
- The help shows `(default: eu from file)`. For a source with `hidesValue`, it shows `(default: from file)`.
- `defaultOf(option, cmd)` gives the value that an option has when it is not typed, the sources it is from, and its error.

An option can refuse a value of a source with `assertSourceValue`. It is not called for a typed value: check that in the action.

```ts
cmd.addOption('--depth <n>', {
  type: 'number',
  assertSourceValue: (depth) => {
    if (Number(depth) < 0) throw new Error('No number below zero.')
  },
})
// Invalid option value --depth <n> from environment: No number below zero.
```

### Environment variables

The plugin `env` gives each option an environment variable. Use it on the root:

```ts
import { env } from '@bemoje/cli/env'

const cli = new Command('app')
  .use(env({ prefix: 'APP' }))
  .addCommand('serve', (cmd) => cmd.addOption('-p, --port [n]', { type: 'number' }))

// APP_SERVE_PORT=80 app serve: opts.port is 80
```

- The name of a variable is the prefix, the names of the commands below the root down to the command that declares the option, and the long flag.
- An option with an `action`, a built-in option and an option with `hideFromConfig` have no variable. Neither has an option whose name every JavaScript object has as a property, such as `--to-string`.
- A variable wins over a config file when `env` is used before the plugin that reads the file.
- Two options with the same variable are an error, which comes before the first command line is parsed or the first help is rendered.
- A flag is on for `true`, `t`, `yes`, `y` and `1` in any case, and off for any other text.
- A list is split at every comma, so a glob such as `{.,}cache` cannot be set by a variable.
- The help never shows the value of a variable. The help of a command ends with a line that names the variable of one of its options as an example.

### Parsing without a command

Four functions work on options and arguments as data. Use them for a command line that is saved, or that the user is still typing.

```ts
const input = parseOptions(['-e', 'ts', '-n', '--no-line-numbers'], cmd.options)

optionValuesOf(input.options) // { ext: ['ts'], lineNumbers: false }
toArgv(input) // ['-e', 'ts', '-n', '--no-line-numbers']
toArgv(input, { longNames: true }) // ['--ext', 'ts', '--line-numbers', '--no-line-numbers']
```

- `parseOptions(argv, options)` gives the typed `options`, the `args` and the `errors`, each in the order they were typed. With `wholeFlags`, for text that is still being typed, an item is an option only when it is a whole flag (`-t`) or a flag with its value (`-t=x`).
- `optionValuesOf(parsed)` gives the value of each typed option, by name. An option with a value that is turned off is `undefined`, and an option that was not typed is left out. With `{ defaultsOf: { cmd, options } }`, it also has the value that each of those options has on the command when it is not typed.
- `toArgv({ options, args })` writes both as argv. With `{ longNames: true }`, every option is written with its long flag. The arguments come first, or last after `--` when one starts with a dash.
- `simplifyOptions(parsed, options, otherwise)` gives the fewest options with the same effect, in the order of `options`. `otherwise` holds the value that each option has when it is not typed: an option that is turned off is left out, unless it would be on without that. `optionValuesOf([], { defaultsOf: { cmd, options } })` gives these values.

### Subcommands

`.addCommand()` adds a subcommand, which the callback declares and returns. It returns the command above, so that the calls chain.

```ts
const cli = new Command('git')
  .setDescription('A version control system')
  .addOption('-v, --verbose', { description: 'Verbose output' })

  .addCommand('clone', (sub) =>
    sub
      .setDescription('Clone a repository')
      .addArgument('<url>')
      .addOption('-d, --depth <n>', { description: 'Shallow clone depth' })
      .setAction((url, opts) => {
        // opts.verbose is inherited from parent
        console.log(`Cloning ${url} with depth ${opts.depth ?? 'full'}`)
      })
  )

  .addCommand('status', (sub) =>
    sub
      .setDescription('Show working tree status')
      .addOption('-s, --short', { description: 'Short format output' })
      .setAction((opts) => {
        console.log('Status:', opts.short ? 'clean' : 'On branch main...')
      })
  )

cli.parseArgv(['clone', 'https://github.com/user/repo', '-d', '1'])
```

- A subcommand inherits the options of the commands above it, also an option that is added later. Such an option can be typed before the name of the subcommand: `git -v clone url`.
- `cmd.options` has the options that were added to the command, and `getCommandOptions(cmd)` has the inherited ones too.
- The subcommand is found, with its types, as `cli.commands.clone`.
- An unknown subcommand is the error ``Unknown command `name` ``.
- A command has an action or subcommands, not both. A command without an action prints its help.

**An action that needs only its context** gets it alone with `onlyCtx`: `.setAction((ctx) => run(ctx.opts), { onlyCtx: true })`. A function outside the command takes the context as `RunContextOf<typeof cmd>`, with the types of that command, or as `RunContext`, which fits every command.

**Aliases** are other names of a command. The help of the command shows all of them, and a list of subcommands shows the shortest in a column of its own.

```ts
new Command('app').addCommand('install', (cmd) => cmd.setAliases('i', 'add'))
new Command('app').addCommand('i | add | install') // the same: the aliases, each before a |, then the name
```

**A default subcommand** runs when the command line names no subcommand: `app src` runs `app search src`. The help of the app also shows the arguments, options, description and examples of that subcommand. `--help` and `--version` stay options of the app.

```ts
new Command('app')
  .addCommand('search', (cmd) => cmd.addArgument('[words...]').setHideFromHelp())
  .addCommand('index')
  .setDefaultCommand('search')
```

**A command that was created on its own** can be added in place of a callback. It is called by the name that it is added under, and inherits `--help` in place of its own.

```ts
const install = new Command('install').addArgument('<name>')
const cli = new Command('app').addCommand('install', install)
```

**Override an option** to change how it is shown, or its default, on one command and the commands below it. It can be an option that the command declares, that it inherits, or that a plugin added.

```ts
new Command('app')
  .addOption('--debug')
  .addCommand('shell', (cmd) =>
    cmd
      .overrideOption('debug', { hideFromHelp: true, hideFromConfig: true })
      .addCommand('install', (cmd) => cmd.overrideOption('debug', { hideFromHelp: false }))
  )
```

- You can change `description`, `group`, `defaultValue`, `defaultValueDescription`, `hideFromHelp` and `hideFromConfig`. Anything else is an error, because the option is still parsed as it was declared.
- The commands above keep the option as it was. When two overrides change the same property, the override of the nearer command wins, and on one command the later override.
- A new `defaultValue` drops the description of the old one. `undefined` changes nothing, so a default can be replaced but not removed. `group: ''` takes the option out of its group.
- A hidden option can still be typed.
- `hideFromConfig: false` takes back what a command above changed. When the option was declared with `true`, it gives the option a place in the config file again, but no environment variable.
- The name is the one that the option has in `opts`. A name that the command has no option of is an error, and so are the built-in `--help` and `--version`. The types refuse most of them, and the rest is an error when a command line is parsed.
- `getCommandOptions`, `findOption`, `defaultOf` and `getDeclaredOptions` give the option as it is with the overrides. `cmd.options` has it as it was declared.

### Parsing and Execution

`parseArgv()` does not run the command. It returns a result:

```ts
const cli = new Command('tool')
  .addArgument('<input>')
  .addOption('-v, --verbose', { description: 'Verbose' })
  .setAction((input, opts) => {
    console.log(`Processing ${input}`)
  })

const result = cli.parseArgv(['file.txt', '-v'])

result.path // string[] - the names of the commands above the command, the root first
result.name // string   - the name of the command
result.argv // string[] - what was typed, without the names of the subcommands
result.args // [string] - the values of the arguments
result.opts // { verbose: true } - the values of the options
result.errors // string[] | undefined - a message for each error
result.optionAction // { name, action } | undefined - the typed option whose action runs in place of the command
result.cmd // Command - the command that the command line is for

// Run the command when you are ready. It gives back what the action returned:
await result.execute()
```

`parseArgv()` goes through these steps in order:

1. The callbacks of the [plugins](#plugins) run, once for the whole app.
2. The command is found: the subcommand that the command line names, or else the default subcommand, or else the command itself.
3. What was typed is split into options and arguments, and the values of the options are normalized.
4. The plugins change the typed options and arguments, such as to expand a preset.
5. An option that was not typed gets the value of a [value source](#value-sources), or else its default.
6. The values are checked. Each error of the command line is in `result.errors`, and is not thrown.

`execute()` goes through these steps in order:

1. When an option with an action was typed, such as `--help`, its action runs and the run is over. This happens also when the command line has errors.
2. When the command line has errors, `execute()` rejects with a `CommandLineError`, and the run is over.
3. The middleware runs, from the root down to the command.
4. The action runs, inside the middleware. A command without an action prints its help.

`execute()` resolves to what the action returned, as an `unknown`. It logs no error, and it does not change `process.exitCode`.

**In the entry file of an app**, use `runCli(cli)`. It parses the command line and executes the result. It logs an error in red, sets `process.exitCode` to 1 and throws nothing. Its setting `argv` is what to parse in place of the command line of the process, or a function that changes that command line.

**To handle the errors yourself**, look at `result.errors` first:

```ts
const result = cli.parseArgv([])
if (result.errors) {
  console.error(result.errors.join('\n'))
  process.exitCode = 1
} else {
  await result.execute()
}
```

### Options with an action

An option with an `action` runs it in place of the action of the command, as `--help` and `--version` do. It runs when the option is typed, also when the command line has errors. It does not run when the option is turned off, or for a default or a value of a value source. `execute()` resolves to what it returns.

```ts
const cli = new Command('tool')
  .addOption('-p, --print-config', { description: 'Print the config', action: ({ logger }) => logger.log(config) })
  .setAction(() => console.log('Running tool...'))
```

For an option that does some work before the action of the command, use a middleware:

```ts
cli.addOption('-c, --clean', { description: 'Clean before running' }).addMiddleware(async (ctx, next) => {
  if (ctx.opts.clean) await clean()
  return next()
})
```

**Replace a built-in option** by adding an option of your own with the long flag `--help` or `--version`. An option of your own can also take the short flag of a built-in option, which then has only its long flag:

```ts
const cli = new Command('server')
  .addOption('-v, --version <v>', { description: 'The version to deploy' }) // replaces -V, --version
  .addOption('-h, --host <addr>', { defaultValue: 'localhost' }) // --help keeps working, without -h
```

### Logger

An action logs with `ctx.logger`, and the help, the version and the errors are logged with it too. It is `console` by default. Set another logger with `setLogger`, for a command and the commands below it. It needs the methods `log`, `info`, `warn`, `error` and `debug`.

```ts
const cli = new Command('tool').setLogger(myLogger)
```

### Middleware

Middleware runs code around the action of a command and of every command below it. `next()` runs the rest, and resolves to what the action returned. A middleware that does not call `next()` stops the command from running.

```ts
const cli = new Command('tool')
  .addMiddleware(async (ctx, next) => {
    const start = Date.now()
    try {
      await next()
    } finally {
      ctx.logger.info(`${[...ctx.path, ctx.name].join(' ')} took ${Date.now() - start} ms`)
    }
  })
  .addMiddleware(async (ctx, next) => {
    if (await isLoggedIn()) {
      await next()
    } else {
      ctx.logger.error('Log in first')
    }
  })
```

- The middleware of the root is outermost. On one command, the middleware that was added first is outermost.
- Middleware does not run for an option with its own action, such as `--help`, or when the command line has errors. Put code that has to run then around `execute()`.
- When a middleware throws, `execute()` rejects with that error.

### Plugins

A plugin adds a feature to a command, such as environment variables or Tab completion. `use` runs the plugin and returns what it returns.

```ts
const cli = new Command('app').use(env({ prefix: 'APP' })).use(completion())
```

**Write a plugin** as a function that takes a command, adds to it, and returns it. With the type parameters, the plugin fits any command, and the types of the command include what the plugin added:

```ts
function verbose<A extends Arguments, O extends Options, S extends SubCommands, P extends PluginApis>(
  cmd: Command<A, O, S, P>
) {
  return cmd.addOption('-v, --verbose', { description: 'Say more.' })
}

new Command('tool').use(verbose).setAction((opts) => {
  opts.verbose // boolean | undefined
})
```

A plugin that adds a command takes a `Command<[], O, S, P>`, without the type parameter for the arguments: a command with arguments has no subcommands.

**Use the plugin builder** for what only a plugin does. `use` passes it as the second parameter, of the type `PluginBuilder`. Each member but `mount` returns the plugin builder, so the calls chain. When the plugin throws, `use` takes out again what the plugin added with the plugin builder, but not what it added with the methods of the command.

| To                                    | Call                        | It runs                                     |
| ------------------------------------- | --------------------------- | ------------------------------------------- |
| offer an object to other code         | `mount(name, api)`          | at once                                     |
| add a command late                    | `onSetup(callback)`         | once, first                                 |
| add options to the commands of others | `onCommandsAdded(callback)` | once, when every command is there           |
| read or check the finished app        | `onReady(callback)`         | once, when every option is there too        |
| change what the user typed            | `transformInput(transform)` | on every command line, before it is checked |
| look up what the user did not type    | `addValueSource(source)`    | on every command line, for each such option |

**Offer an object** to other code with `mount`. The object is then `cmd.plugins.<name>` on the command and on every command below it. In an action it is `ctx.cmd.plugins.<name>`.

```ts
type PluginApisBefore = PluginApis & { greeter?: never } // the name must be free

function greeter<A extends Arguments, O extends Options, S extends SubCommands, P extends PluginApisBefore>(
  cmd: Command<A, O, S, P>,
  pluginBuilder: PluginBuilder<A, O, S, P>
) {
  return pluginBuilder.mount('greeter', { greet: () => `Hello from ${cmd.name}` })
}

new Command('tool')
  .use(greeter)
  .setAction((ctx) => ctx.logger.log(ctx.cmd.plugins.greeter.greet()), { onlyCtx: true })
```

- `mount` returns the command, typed with the object. Call `mount` before you add anything else: a name that is taken is an error, and then nothing is added. A name is taken when the command, or a command above or below it, has a plugin of that name.
- Create the object inside the plugin, so that two commands never share one.
- A plugin that needs another plugin says so in its type: `P extends PluginApis & { greeter: { greet: () => string } }`. Without the other plugin, `use` does not compile.
- Use a plugin before you add the commands that need it. The type of a command has the plugins that were there when the command was added. A plugin that is used later is there when the app runs, but not in the type. So are the plugins above a command that was created on its own.

**Wait for the app.** A plugin runs at once, often before the app has declared its commands. What has to wait goes in a callback for one of three moments. Each moment happens once for the whole app, in this order, before any command parses its first command line or renders its first help:

1. `onSetup`: the app has declared its commands. Add a command here.
2. `onCommandsAdded`: every command is there. Add options to the commands of the app and of other plugins here.
3. `onReady`: every command and every option is there. Read or check the app here, and add nothing.

This plugin gives an option to every command directly below its own, also to the commands that other plugins add:

```ts
cli.use((cmd, pluginBuilder) => {
  pluginBuilder.onCommandsAdded(() => {
    // the type of a command in `commands` has no methods, and instanceof gives them
    for (const sub of Object.values(cmd.commands)) if (sub instanceof Command) sub.addOption('--dry-run')
  })
  return cmd
})
```

- In each moment, the callbacks of the root run first, then the callbacks of the commands below it, depth first. The callbacks of one command run in the order they were added.
- A callback that is added while its moment runs still runs, after the others. A callback that is added after its moment has ended is an error, because it would never run.
- Adding a command in `onCommandsAdded` is an error. So is adding a command, an argument, an option, a version or an override of an option in `onReady`. Only the methods of a command check this: a write straight to `cmd.options` or `cmd.commands` is not seen.
- The order in which you use the plugins does not matter to `onReady`: its callbacks see every command and option, whichever plugin added it.
- A callback that parses a command line or renders help does so with what the app has at that point.
- An error that a callback throws reaches the code that called `parseArgv` or `renderHelp`. That callback does not run again. The callbacks after it run at the next command line.
- An async callback is an error, because nothing waits for it.

**Change the input** with `transformInput`. The transform gets the options and the arguments that the user typed, as a `ParsedInput`, and the command that the command line is for. An option that the command does not have is not among them: it is an error. The transform returns the options and the arguments to use in their place:

```ts
cli.use((cmd, pluginBuilder) => {
  pluginBuilder.transformInput(({ options, args }) => {
    return { options: options.filter(({ option }) => option.name !== 'legacy'), args }
  })
  return cmd
})
```

A transform is used for its command and for the commands below it. The transforms of the root run first, and each transform gets what the one before it returned. An error that a transform throws is an error of the command line.

[Value sources](#value-sources) says how `addValueSource` works.

### Completion

The plugin `completion` lets Tab complete the app in PowerShell and bash. Use it on the root, which has subcommands and no arguments or action of its own:

```ts
new Command('app').use(completion())
```

It adds the command `completion`, for the shells `bash` and `powershell`:

- `app completion install <shell>` adds a line to the profile of the shell, which loads the completion in every new terminal. It shows the change and asks first. `--yes` does not ask, and `--profile <file>` names another file than the default profile. Both can only be typed. Without `--yes` and without a terminal to ask in, nothing changes.
- `app completion uninstall <shell>` takes the line out, in the same way.
- `app completion print <shell>` prints the script that the line loads.

The script asks the app for the candidates at every Tab. For the command that the items before the cursor lead to, Tab completes:

- the names of its subcommands, but not their aliases;
- its long flags, declared and inherited, after a dash, and the `--no-<long>` flags after `--no`;
- the choices of an option or an argument, where its value is typed.

A command or an option that is hidden from the help is not completed. Where the app has no candidate, the shell completes file names. Windows PowerShell 5.1 asks for nothing after `-` or `--` alone. At a Tab, `runCli` logs no error and exits with 0. Each Tab starts the app, so import what only an action needs inside that action.

A menu of PowerShell, such as `MenuComplete` or PSFzf, shows each candidate with its description, cut to the width of the terminal. bash shows the candidates alone.

**In the profile**, the line stands between the comments `# >>> app completion >>>` and `# <<< app completion <<<`.

- `install` replaces a block that is there, and a line that loads the script without the comments. `uninstall` removes both.
- A line that is part of something longer stays, and the command names it, such as the only line in an `if` of bash.
- When a block is not whole, or when there is more than one, the command changes nothing and says so. So it does for a file that is neither UTF-8 nor UTF-16 LE.
- Nothing else in the file changes. When a write is interrupted, `<profile>.before-completion` has what the profile held.

**Settings** of the plugin:

- `addedScript(shell)` gives code that the shell loads along with the completion.
- `summary` and `description` are for the help of the command `completion`.
- `formerName` is the name that the command had in an earlier version of the app. A hidden command keeps that name, because a profile may still run it. For the same reason, `app completion <shell>` still prints the script.

**Choices that are only known when the app runs** come from a plugin that replaces `optionAsShown` of the help. Both the help and Tab completion use them. `plugins.completion.script(shell)` gives the script to other code.

```ts
cmd.extendHelp((help) => {
  const asShown = help.optionAsShown.bind(help)
  help.optionAsShown = (option) => {
    return option.long === 'branch' ? { ...asShown(option), choices: branches() } : asShown(option)
  }
})
```

### Help Output

The help is made from the declarations of a command. `--help` prints it, and `renderHelp()` returns it.

```ts
const cli = new Command('my-tool')
  .setVersion('1.0.0') // -V, --version; with { short: 'v' }, -v
  .setDescription('A great CLI tool')
  .addArgument('<input>')
  .addOption('-v, --verbose', { description: 'Verbose output' })

// The help puts the name of the app in front: 'my-tool in.txt -v'
cli.addExample('in.txt -v', 'Read in.txt, verbosely.')

cli.renderHelp() // with colors
cli.renderHelp({ noColor: true }) // without colors
```

The help of a command ends with its examples and the examples of the commands below it.

**Change the settings of the help** with `.setHelpSettings()`, for a command and the commands below it:

```ts
cli.setHelpSettings({
  sortSubcommands: false, // in the order they were added, and not by group and name
  sortOptions: false, // in the order they were added, and not by flag
  helpWidth: 120,
  recursive: true, // list the commands at every depth, indented, with the path of their aliases
  truncateOrWrap: 'truncate', // cut a line that is too long, and end it in ' ...'
})
```

**Change more than settings** with `.extendHelp()`. Its callback runs each time help is rendered, and can replace the methods of the `Help` object that it gets:

```ts
cli.extendHelp((help) => {
  help.styleTitle = (str) => str.toUpperCase()
})
```

Some of the methods to replace:

| Method                      | What it gives                                                       |
| --------------------------- | ------------------------------------------------------------------- |
| `optionAsShown(option)`     | the option that the help describes, such as with other choices      |
| `styleTitle(str)`           | a heading, such as "Usage" or "Options", with its style             |
| `styleUsage(str)`           | the usage line with its style                                       |
| `styleOptionTerm(str)`      | the flags of an option with their style                             |
| `styleSubcommandTerm(str)`  | the alias, name, options and arguments of a subcommand with a style |
| `styleArgumentTerm(str)`    | an argument with its style                                          |
| `styleDescriptionText(str)` | a description of any kind with its style                            |
| `formatItem(term, w, desc)` | one line of a list: the term, padded, and its description           |
| `boxWrap(str, width)`       | a text, wrapped at whitespace                                       |

### Type Safety

Each call in the chain returns a command with a new type, so the action gets the types of what was declared:

```ts
const cmd = new Command('example')
  .addArgument('<name>') // A = [string]
  .addArgument('[count]', { defaultValue: '1' }) // A = [string, string]
  .addOption('-v, --verbose', {}) // O = { verbose?: boolean, ... }
  .addOption('-f, --format <type>', {}) // O = { verbose?: boolean, format: string, ... }
  .setAction((name, count, opts) => {
    // name: string, count: string, opts: { verbose?: boolean, format: string, ... }
  })
```

Arguments in an order that cannot work do not compile, such as a required argument after one that may be left out.

### Helpers

These functions find commands and options. They take any command.

```ts
import {
  findCommand,
  findOption,
  getCommandOptions,
  parseOptionFlags,
  getCommandAncestors,
  getCommandAndAncestors,
} from '@bemoje/cli'

// Find a subcommand by its name or an alias
const sub = findCommand(cli, 'clone') // Command | undefined
const sub2 = findCommand(cli, 'cl') // by an alias

// Find an option by its name, its short flag or its long flag
const opt = findOption(cli, 'verbose') // Option | undefined
const opt2 = findOption(cli, '-v') // by short flag
const opt3 = findOption(cli, '--verbose') // by long flag

if (sub) {
  // List the options that a command declares and inherits
  getCommandOptions(sub) // Option[]

  // List the commands above a command
  getCommandAncestors(sub) // [parent, grandparent, ...]
  getCommandAndAncestors(sub) // [sub, parent, grandparent, ...]
}

// Split the flags of an option into their parts
parseOptionFlags('-o, --output <dir>')
// => { short: 'o', long: 'output', name: 'output', argName: 'dir' }
```
