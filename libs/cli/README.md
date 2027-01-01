# @bemoje/cli

A type-safe CLI framework for building command-line interfaces with typed arguments, options, subcommands, and auto-generated help - without execution coupling.

[![TypeScript](https://img.shields.io/badge/TypeScript-6-blue)](https://www.typescriptlang.org/) [![Module](https://img.shields.io/badge/Module-ESM-yellow)](https://nodejs.org/api/esm.html)

## Exports

<!-- EXPORTS_START generated, overwritten -->

- [**Command**](./src/Command.ts): a type-safe CLI composer that can parse argv and generate help without execution coupling.
- [**CommandLineError**](./src/CommandLineError.ts): What running a parsed command line rejects with when it is not valid: an option that is not known, an argument that is missing, a value that is not allowed. The message of the error has a line for each problem.
- [**Help**](./src/Help.ts): This is a fork of the Help class from the 'commander' npm package. The Help class method names as well as the expected interface of the Command instance to parse, are both similar, but different and not compatible without custom adaptations.
- [**completion**](./src/completion.ts): The plugin of the root of a CLI whose commands, flags and choices Tab completes in PowerShell and bash, from the commands as they are at that moment. It adds the command that prints the script of a shell. The script completes the app by its name and its aliases.
- [**defaultOf**](./src/defaultOf.ts): What an option of a command has when it is not typed: the answer of the first source that gives one, else the default of the developer, as it holds on the command. A list that adds to its default has that and every answer, the developer's first, down to a source that replaces the default.
- [**env**](./src/env.ts): The plugin of the root of a CLI whose options each have an environment variable, which is their value when they are not typed. It is named by the prefix, the names of the commands to the one that declared the option, and the long name of the option. An option that has an action or is hidden from the config, there or on the command, has none. Two options with one variable are an error, thrown when the commands are first read or help is first rendered. It is looked for when every command has added what it adds by then, whatever the order they and the plugins were declared in: also an option that a subcommand adds only then counts.
- [**findCommand**](./src/findCommand.ts): Finds subcommand by name or alias
- [**findConfigurableCommand**](./src/findConfigurableCommand.ts): The command that declared the option of the command, which names its environment variable. Undefined when the option may not be set for good, as it holds there or on the command.
- [**findDeclaringCommand**](./src/findDeclaringCommand.ts): The command that an option of the command was added to: itself, or the nearest above it that has the long name. A built-in option and one of your own with that name are two.
- [**findOption**](./src/findOption.ts): Finds option by name, short name or long name, among the options that apply to the command: its own and those it inherits
- [**findUnknownOptionIndex**](./src/findUnknownOptionIndex.ts): Returns the index in argv of the first word that reads as an option and is none of the command's (its own and those it inherits): long (`--name`, `--name=value`, `--no-name` for a flag), short, or shorts given together (`-pf`). The value of an option that takes one is skipped, as the parser takes it. -1 when there is no such word before `--`. A caller can end the options there, with `--`, to hand what follows on to another program.
- [**getCommandAncestors**](./src/getCommandAncestors.ts): Returns all ancestor commands excluding this command
- [**getCommandAndAncestors**](./src/getCommandAndAncestors.ts): Returns command and all ancestor commands in hierarchy
- [**getCommandAndSiblings**](./src/getCommandAndSiblings.ts): Returns all sibling commands of the given command, including the command itself if it has a parent
- [**getCommandOptions**](./src/getCommandOptions.ts): Returns the options that apply to a command: its own and those it inherits, the options of the root first. A built-in option (--help, --version) gives way to an option with its long name or its short flag, whichever of the two was added first: it is replaced, or keeps its long name only (as a copy: the option of the ancestor is not changed). Of two built-ins with one long name, the nearer counts. Each is as the overrides of the command and of those above it leave it.
- [**getCommandSiblings**](./src/getCommandSiblings.ts): Returns all sibling commands of the given command, excluding the command itself.
- [**getOwnOptions**](./src/getOwnOptions.ts): The options added to the command, without those it inherits, each as it holds on it.
- [**isConfigurable**](./src/isConfigurable.ts): Whether the option may be set for good, as by a config or an environment variable: then a preset may hold it too. Not one that is built in, has an action or is hidden from the config.
- [**optionValuesOf**](./src/optionValuesOf.ts): The value of each option that is given, by its name: the later one wins, a list grows, and `--no-<long>` turns a flag off. An option with a value that is turned off is in it as undefined. An option that is not given is not in it, unless it is among those of `defaultsOf`.
- [**parseOptionFlags**](./src/parseOptionFlags.ts): Parses option flags string into its components. The long name is words of letters, digits and underscores, a letter first, with one dash between two words.
- [**readOptions**](./src/readOptions.ts): Reads words as the command line reads them: the options given, in their order, and what is wrong with them. A required option that is not given is no error. An argument that is no option nor the value of one is a value of the option that arguments are routed to. To read several lines in a row, read each on its own and join the lists.
- [**resolveGivenOptions**](./src/resolveGivenOptions.ts): The options given as they end up, as few entries as say it: a later value has replaced an earlier one, a list has no value twice, and what ends off is gone. An option is named by its short flag where it has one, and its implicit value is left out. The entries are in the order of `options`, and an option that is not among those is left out. What turns an option off is said only where it would else be on.
- [**runCli**](./src/runCli.ts): Runs a command as the CLI that the process is: parses the command line, runs what it asks for and gives back what that returned. An error, of a command line that is not valid or thrown by what ran, is logged in red with the logger of the command that matched, that of `cli` when none did yet, and the exit code of the process is set to 1: nothing is thrown, and the process is not ended, so what is still to be done is done. What `ansi-colors` colors, the help too, has no color in a pipe or a file, nor where `NO_COLOR` is set and not empty; `FORCE_COLOR=1` keeps it. Where the shell asks for the candidates of Tab completion, an error is no candidate: nothing is logged, and the exit code stays 0. It is what the entry file of a CLI ends with. A program that calls a command as a function parses the words and executes the result itself, and decides what an error means.
- [**writeOptionWords**](./src/writeOptionWords.ts): Writes options as the words that give them, the inverse of reading them: the order and the names are kept, also of what is turned off. A value that starts with a dash is written in one word with its long name, and an implicit value is not written.

Types:

- [**ActionHandler**](./src/types/ActionHandler.ts): Action handler function type, which receives parsed arguments and options as well as the context of the run. What it returns, or what that resolves to, is what running the parse result gives back.
- [**AllowedArgumentUsage**](./src/types/AllowedArgumentUsage.ts): Helper type to infer allowed argument usage patterns based on the command's existing argument types. None on a command with subcommands: a word after its name could then be either.
- [**AllowedSubcommandName**](./src/types/AllowedSubcommandName.ts): The name of a subcommand to add. None is allowed on a command with arguments: a word after its name could then be a subcommand or an argument, and nothing tells which.
- [**Argument**](./src/types/Argument.ts): Base descriptor for command-line arguments with shared properties
- [**ArgumentOptions**](./src/types/ArgumentOptions.ts): The options of an argument of any kind: the fields of all kinds in one
- [**ArgumentUsage**](./src/types/ArgumentUsage.ts): Union of all argument usage pattern types
- [**Arguments**](./src/types/Arguments.ts): Parsed command-line arguments
- [**BooleanOptionOptions**](./src/types/BooleanOptionOptions.ts): Boolean flag option. Usage: `-v, --verbose`
- [**CompletionCandidate**](./src/types/CompletionCandidate.ts): A word that may be typed at the cursor, and what the help says of it
- [**CompletionPlugin**](./src/types/CompletionPlugin.ts): What the plugin of Tab completion puts on a command
- [**CompletionShell**](./src/types/CompletionShell.ts): A shell that can complete a CLI: PowerShell is 7 and Windows PowerShell 5.1
- [**ConsoleLike**](./src/types/ConsoleLike.ts): What a command logs with: `console`, or a logger of the same methods.
- [**EnvPlugin**](./src/types/EnvPlugin.ts): What the plugin of the environment puts on the root.
- [**Example**](./src/types/Example.ts): An example of a command: a command line, and what it does
- [**GivenOption**](./src/types/GivenOption.ts): An option as it is named in the words, with the values given to it there.
- [**HelpSettings**](./src/types/HelpSettings.ts): The settings of the help, its properties without its methods: those given are set, the others left as they are.
- [**ICommand**](./src/types/ICommand.ts): A command as it is read: what the help, the parser and the helpers that walk the tree of commands take. Any command is one, whatever its typed arguments, options and action, which make two command types unassignable.
- [**IHelp**](./src/types/IHelp.ts): The settings and methods that render the help text of a command.
- [**InferActionArgs**](./src/types/InferActionArgs.ts): Infer the argument type of the action of a command.
- [**InferActionOptions**](./src/types/InferActionOptions.ts): Infer the options type of the action of a command.
- [**InferAddOptionResult**](./src/types/InferAddOptionResult.ts): Helper type to infer the resulting Command type after adding an option with specific options
- [**InferAddedArgumentType**](./src/types/InferAddedArgumentType.ts): The type of the value of an argument that is added with these options: one of their choices, or any string
- [**Middleware**](./src/types/Middleware.ts): A function around the action of a command and of every command below it; not around the action of an option, as that of `--help`. `next()` runs what is inside and resolves to what the action returned; a middleware that does not call it ends the run. What the middleware returns is awaited and otherwise ignored.
- [**Option**](./src/types/Option.ts): Base descriptor for command-line options with shared properties
- [**OptionActionHandler**](./src/types/OptionActionHandler.ts): The action of an option, which runs in place of the action of the command when the option is given, as `--help` does. What it returns (or resolves to) is what running the parse result gives back.
- [**OptionChanges**](./src/types/OptionChanges.ts): What a command may change of an option it has: how it is shown and what it has by default, nothing of how it is read. What is left out stays as it is.
- [**OptionDefault**](./src/types/OptionDefault.ts): What an option has on a command when it is not typed.
- [**OptionOptions**](./src/types/OptionOptions.ts): The options of an option of any kind: the fields of all kinds in one
- [**OptionOverride**](./src/types/OptionOverride.ts): What a command changes of an option it has, for itself and for the commands below it.
- [**OptionUsage**](./src/types/OptionUsage.ts): Union of all option usage pattern types. The short flag may be left out: `--long`
- [**OptionValueOf**](./src/types/OptionValueOf.ts): One value of an option of that type
- [**OptionValueType**](./src/types/OptionValueType.ts): What the words of an option that takes a value are read as
- [**OptionalArgumentOptions**](./src/types/OptionalArgumentOptions.ts): Optional positional argument with string default. Usage: `[name]`
- [**OptionalArgumentOptionsWithDefaultValue**](./src/types/OptionalArgumentOptionsWithDefaultValue.ts): Optional positional argument with required string default. Usage: `[name]`
- [**OptionalArgumentUsage**](./src/types/OptionalArgumentUsage.ts): The usage of an argument that may be left out, in square brackets
- [**OptionalOptionOptions**](./src/types/OptionalOptionOptions.ts): Option with an optional value. Usage: `-o, --output [path]`. With a default value of `'dist'` and an implicit value of `'.'`, it is `'dist'` when not given, `'.'` for `--output` alone, `'lib'` for `--output lib`, and nothing for `--no-output`.
- [**OptionalVariadicArgumentOptions**](./src/types/OptionalVariadicArgumentOptions.ts): Optional variadic argument with array default. Usage: `[name...]`
- [**OptionalVariadicArgumentUsage**](./src/types/OptionalVariadicArgumentUsage.ts): The usage of an argument that takes any number of words, none too, in square brackets with dots
- [**OptionalVariadicOptionOptions**](./src/types/OptionalVariadicOptionOptions.ts): Optional option accepting variadic values with defaults. Usage: `-e, --exclude [patterns...]`
- [**Options**](./src/types/Options.ts): Parsed command-line options
- [**ParseArgvResult**](./src/types/ParseArgvResult.ts): What parsing a command line gives: the command that matched, its parsed arguments and options, and a function that runs its action.
- [**Plugins**](./src/types/Plugins.ts): The plugins of a command by their names: what each put on it
- [**RequiredArgumentOptions**](./src/types/RequiredArgumentOptions.ts): Required positional argument descriptor. Usage: `<name>`
- [**RequiredArgumentUsage**](./src/types/RequiredArgumentUsage.ts): The usage of an argument that has to be given, in angle brackets
- [**RequiredOptionOptions**](./src/types/RequiredOptionOptions.ts): Required option with a value. Usage: `-f, --file <path>`
- [**RequiredVariadicArgumentOptions**](./src/types/RequiredVariadicArgumentOptions.ts): Required variadic argument accepting variadic values. Usage: `<name...>`
- [**RequiredVariadicArgumentUsage**](./src/types/RequiredVariadicArgumentUsage.ts): The usage of an argument that takes one word or more, in angle brackets with dots
- [**RequiredVariadicOptionOptions**](./src/types/RequiredVariadicOptionOptions.ts): Required option accepting variadic values. Usage: `-i, --include <patterns...>`
- [**RunContext**](./src/types/RunContext.ts): What an action, the action of an option and a middleware are given of the run they are part of: the command that matched, what was parsed for it, and a logger. The context of any command is one of this type, so a function that takes one takes the context of every command.
- [**RunContextOf**](./src/types/RunContextOf.ts): The context of a run of a command: its arguments, its options with those it inherits, its subcommands and plugins.
- [**SubCommands**](./src/types/SubCommands.ts): The subcommands of a command, by their names: any command is one, whatever its typed arguments and options
- [**SubcommandNameOf**](./src/types/SubcommandNameOf.ts): The name of a subcommand as it is added: alone, or after its aliases, each before a `|`. `'s | search'` is `'search'`.
- [**ValueSource**](./src/types/ValueSource.ts): Where the value of an option comes from when it is not typed, as the environment or a config.

<!-- EXPORTS_END -->

## Installation

```bash
npm install @bemoje/cli
```

## Features

- **Full type inference** - Arguments, options, and parsed results are fully typed. The types update as you chain `.addArgument()` and `.addOption()` calls.
- **Declarative, chainable API** - Build commands fluently with method chaining; each call returns a narrowed type.
- **Subcommand hierarchies** - Nest commands arbitrarily deep. A subcommand inherits the options, middleware, logger and help settings of its ancestors, also those added after it.
- **Auto-generated help** - Colorized, grouped, and wrapped help output from your command definitions. Fully customizable via the `Help` class.
- **Built-in `--help` and `--version` flags** - `--help` is added to every root command, `--version` with `setVersion()`. An option of your own with the same long name replaces one, and one of your own may take its short flag.
- **Options with an action** - An option can carry an action that runs in place of the action of the command when it is given, as `--help` does.
- **Middleware** - Wrap the work of a command and of every command below it: timing, setup and teardown, a guard.
- **Plugins** - A feature that adds options and commands to a command is one `use` of it, with its types, and what it gives is on the command.
- **Completion** - Tab completes the commands, flags and choices of an app in PowerShell and bash, by one plugin.
- **Parse-only design** - `parseArgv()` returns a result object with `args`, `opts`, `errors`, `optionAction`, and an `execute()` method. You control when and whether execution happens.
- **Validation** - Missing required arguments and options, options given without their value, unknown options and subcommands, arguments no definition takes, and invalid choices are reported as errors on the result.
- **Variadic arguments and options** - Both arguments and options support variadic (`...`) syntax to collect multiple values into arrays.
- **Value sources** - Where an option that is not typed gets its value is a list that plugins add to: the `env` plugin gives each option an environment variable.
- **Argument and option choices** - Restrict allowed values with `choices` arrays; violations are reported as validation errors.
- **Number options** - `type: 'number'` gives numbers, and refuses a word that is none.
- **Negation** - `--no-<long>` turns off a flag, and an option with an implicit value.
- **Routed arguments** - A list option can take every argument that is no option: `find foo` as `find --filepath foo`.
- **Reading and writing options** - `readOptions`, `optionValuesOf` and `writeOptionWords` read words as a command does, and write them again.
- **kebab-case to camelCase mapping** - Multi-word option names like `--output-dir` are automatically available as `opts.outputDir`.
- **Hidden commands and options** - Exclude items from help output while keeping them functional.
- **Grouped help sections** - Organize options and subcommands into named groups in the help output.

## Usage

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

Arguments are positional values parsed from `argv`. They support required (`<name>`), optional (`[name]`), and variadic (`<name...>`, `[name...]`) forms.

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

**Variadic arguments** collect all remaining positional values into an array. Only the last argument may be variadic.

```ts
const cmd = new Command('concat').addArgument('<files...>').setAction((files, opts) => {
  // files is string[]
  console.log(`Concatenating: ${files.join(', ')}`)
})

cmd.parseArgv(['a.txt', 'b.txt', 'c.txt'])
// args: [['a.txt', 'b.txt', 'c.txt']]
```

**Choices** can restrict which values are accepted:

```ts
const cmd = new Command('deploy').addArgument('<env>', { choices: ['dev', 'staging', 'prod'] })
```

**Ordering rules** are enforced at both the type level and at runtime:

- Required arguments must come before optional ones
- Only the last argument may be variadic
- An argument that is left out is its default, else `undefined` (`[]` when variadic): the action gets one parameter per argument, always
- A command with arguments cannot have subcommands, and a command with subcommands cannot have arguments: a word after its name could then be either. It can have options and an action.

### Options

Options are named flags parsed from `argv`. The format is `-<short>, --<long> [value-syntax]`, or `--<long> [value-syntax]` for an option without a short flag.

An option written with `<value>` is required: when it is not given and has no `defaultValue` and no value of a source, `parseArgv()` reports `Missing option ...` in `errors`. Write it `[value]` when it may be left out, or give it `required: false`, which keeps `<value>` in the help. In every case, an option that takes a value must be given one: `--output` at the end of argv, or followed by another option, is the error `Option --output requires a value`. A `[value]` option with an `implicitValue` is the exception: given without a value, it has that one (`.addOption('-c, --cwd [dir]', { implicitValue: '.' })`: `--cwd` is `.`). So is a `[values...]` option: given without a value, it is an empty list, also when it has a `defaultValue`, which is how that is cleared. A value is given as `--output dist`, `--output=dist`, `-o dist`, `-odist` or `-o=dist`; a negative number or a lone `-` is taken as a value, and any value that starts with `-` can be given with `=` (`--output=-x`).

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

**Variadic options** collect multiple values into an array, up to the next option or `--`. Given more than once, they keep the values of every time. An optional one (`[patterns...]`) given with no value is `[]`:

```ts
const cmd = new Command('lint')
  .addOption('-i, --include <patterns...>', { description: 'Include globs' }) // required: string[]
  .addOption('-e, --exclude [patterns...]', { description: 'Exclude globs', defaultValue: ['node_modules'] })

cmd.parseArgv(['-i', 'src', 'lib', '-e', 'test'])
// opts.include: ['src', 'lib']
// opts.exclude: ['test']
```

**Numbers** - with `type: 'number'`, the values, the `defaultValue`, the `implicitValue`, the `choices` and `opts.<name>` of an option that takes a value are numbers, a list `number[]`. A word that is no plain decimal, as `12`, `-3` and `0.5` are (not `1e3`, `0x10`, `.5` or `+1`), is an error that names the flag, also in a variable. Choices are compared as numbers. Such an option takes no `normalizeValue`; whether a number is whole or in range is yours to check.

```ts
const cmd = new Command('serve').addOption('-p, --port [n]', { type: 'number', defaultValue: 8080 })

cmd.parseArgv(['--port', '3000']).opts.port // number: 3000
```

**A list that adds** - what is given replaces the default of a list. With `addsToDefault`, it comes after the default instead, no value twice. The help says `adds to the default`.

```ts
const cmd = new Command('scan').addOption('-i, --ignore [globs...]', {
  addsToDefault: true,
  defaultValue: ['.git'],
})

cmd.parseArgv(['-i', 'tmp', '.git']).opts.ignore // ['.git', 'tmp']
```

**Option choices** restrict valid values:

```ts
const cmd = new Command('format').addOption('-f, --format <type>', {
  description: 'Output format',
  choices: ['json', 'xml', 'yaml'],
})
```

**Normalized values** - `normalizeValue`, of an option that takes a value, makes a value as it is written into the one that is kept, so that a list and what is written again see that one. It is applied to every value given in words and to those of a value source, not to a `defaultValue` or an `implicitValue`. `choices` are checked against the normalized value. It leaves what it has made as it is, as that is read again. What it throws is an error of the command line:

```ts
const cmd = new Command('find').addOption('-e, --ext [exts...]', {
  normalizeValue: (ext) => (ext.startsWith('.') ? ext : `.${ext}`),
})

cmd.parseArgv(['-e', 'ts', '.md'])
// opts.ext: ['.ts', '.md']
```

**Value sources** say what an option has when it is not typed. `addValueSource` adds one to a command, and it holds on the commands below it:

```ts
const fromFile: Record<string, string> = { region: 'eu' }

const cmd = new Command('deploy')
  .addValueSource({ name: 'file', valueOf: (option) => fromFile[option.name] })
  .addOption('--region <name>', { defaultValue: 'us' })

cmd.parseArgv([]).opts.region // 'eu'
```

- What is typed wins, then the sources in the order added, those of the root first, then `defaultValue`, as [overridden](#subcommands) on the command.
- A list that adds has them all, no value twice: the `defaultValue`, each answer, the last added first, then what is typed. With `replacesDefault`, the answer of a source takes the place of the `defaultValue` and of the sources after it.
- `valueOf(option, cmd)` answers with the value in the type of the option, or nothing. It is checked as a typed value is (type, `choices`, `normalizeValue`). What it throws, or what is wrong, is an error of the command line that names the option and the source.
- A check of your own is said the same way when the option has it: `assertSourceValue(value)` is given each value of a source and throws for one the option does not take. A typed value is not given to it.

  ```ts
  cmd.addOption('--depth <n>', {
    type: 'number',
    assertSourceValue: (depth) => {
      if (Number(depth) < 0) throw new Error('No number below zero.')
    },
  })
  // Invalid option value --depth <n> from environment: No number below zero.
  ```

- The help shows `(default: eu from file)`, or `(default: from file)` with `hidesValue`.
- `defaultOf(option, cmd)` gives that value, what it is from and what is wrong with it.

**Environment variables** - `env` is the plugin of the root that adds the source `environment`:

```ts
import { env } from '@bemoje/cli/env'

const cli = new Command('app')
  .use(env({ prefix: 'APP' }))
  .addCommand('serve', (cmd) => cmd.addOption('-p, --port [n]', { type: 'number' }))

// APP_SERVE_PORT=80 app serve: opts.port is 80
```

The variable of an option is the prefix, the commands from below the root to the one that declared it, and its long name. An option that has an action or is hidden from the config, there or on the command, has none, and two options with one variable are an error, checked after every `beforeRead`. A flag is on for `true`, `t`, `yes`, `y` and `1` in any case. A comma always parts a list, so a glob such as `{.,}cache` is for a config or the command line. The help never shows a value of the environment, and ends with one line that says the rule.

**Hidden from the config** - an option with `hideFromConfig: true` has no property in the config file of an app that takes its defaults from one, and no environment variable.

**Hidden from the help** - the help leaves out an option with `hideFromHelp: true`, and a command after `setHideFromHelp()`:

```ts
const cmd = new Command('tool').addOption('-x, --experimental', {
  description: 'Experimental feature',
  hideFromHelp: true,
})
```

**Grouped options** appear under custom headings in help: the group in start case, ending in `Options` (`Network Options`). A group of commands (`setGroup`) is `<Group> Commands`; the rest are under `Options` and `Commands`.

```ts
const cmd = new Command('server')
  .addOption('-p, --port <n>', { description: 'Port number', group: 'Network' })
  .addOption('-H, --host [addr]', { description: 'Host address', group: 'Network' })
  .addOption('-v, --verbose', { description: 'Verbose logging', group: 'Logging' })
```

**Negation** - `--no-<long>` turns a flag off, and an option written `[value]` that has an `implicitValue`, no list: it then has no value, neither its default nor that of a source. It takes no value (`--color=false` is an error), and a later word wins. The help says so after the description, but not for `--help`, `--version` and an option with an `action`:

```ts
const cmd = new Command('build')
  .addOption('-c, --color', { description: 'Color the output.' })
  // help: -c, --color  Color the output. (negate: --no-color)
  .addOption('--open [editor]', { implicitValue: 'code', defaultValue: 'vim' })

cmd.parseArgv(['--color', '--no-color', '--no-open'])
// opts: { color: false }
```

Any other option that takes a value cannot be negated: a later value replaces an earlier one, and a list only grows. An option with a `[value]`, a `defaultValue` and an `implicitValue` is typed as one that may have no value.

**Routed arguments** - the arguments that are no option, nor the value of one, are values of the list option with `routeArgumentsHere`, where they stand. Its command declares no arguments, and a first such argument that names a subcommand still names it.

```ts
const cmd = new Command('find')
  .addOption('-f, --filepath [globs...]', { routeArgumentsHere: true })
  .addOption('-n, --line-numbers')

cmd.parseArgv(['src', '-n', 'lib'])
// opts.filepath: ['src', 'lib']
```

**Reading words yourself**, as of a line that is stored or typed:

- `readOptions(words, options)` gives the options in their order (`given`), the arguments that are routed to no option (`unroutedArguments`) and what is wrong (`errors`). With `wholeWords`, for text that is still being typed, an option is only a word of its own (`-t`) or one with its value (`-t=x`); a long name in another case (`--lineNumbers`) is still an unknown option.
- `optionValuesOf(given)` gives the value of each option given: one with a value that is turned off is `undefined`, one that is not given is not there. With `{ defaultsOf: { cmd, options } }`, what those options have on the command when not typed fills in the rest.
- `writeOptionWords(given)` writes them as words again, with `{ longNames: true }` each option by its long flag.
- `resolveGivenOptions(given, options, otherwise)` gives them as they end up, in the order of `options`: written, the shortest words that say the same. `otherwise` is what each option has when nothing is given, by name: what turns one off is said only where that is on.

```ts
const { given } = readOptions(['-e', 'ts', '-n', '--no-line-numbers'], cmd.options)

optionValuesOf(given) // { ext: ['ts'], lineNumbers: false }
writeOptionWords(given) // ['-e', 'ts', '-n', '--no-line-numbers']
writeOptionWords(given, { longNames: true }) // ['--ext', 'ts', '--line-numbers', '--no-line-numbers']
```

**kebab-case to camelCase** - multi-word option names are automatically camelCased:

```ts
const cmd = new Command('build').addOption('-o, --output-dir <path>', { description: 'Output directory' })

cmd.parseArgv(['--output-dir', '/tmp'])
// opts.outputDir: '/tmp'
```

The long flag is read only as it is declared: `--outputDir` is an unknown option, and the error says `Did you mean --output-dir?`.

### Subcommands

`.addCommand()` adds a subcommand, configured by an optional callback, and returns the parent with the subcommand typed in `commands`: `cli.addCommand('clone').commands.clone`.

Options defined on the parent are inherited by subcommands, also those added to the parent after the subcommand, and may be given before the subcommand's name (`git -v clone url`). `cmd.options` holds the options added to that command; `getCommandOptions(cmd)` gives these and the inherited ones. An unknown subcommand name is reported as ``Unknown command `name` `` in `errors`.

**A command overrides an option it has**, its own, an inherited one or one of a plugin, without declaring it anew:

```ts
new Command('app')
  .addOption('--debug')
  .addCommand('shell', (cmd) =>
    cmd
      .overrideOption('debug', { hideFromHelp: true, hideFromConfig: true })
      .addCommand('install', (cmd) => cmd.overrideOption('debug', { hideFromHelp: false }))
  )
```

- **What changes:** `description`, `group`, `defaultValue` (of the type of the option), `defaultValueDescription`, `hideFromHelp` and `hideFromConfig`. Anything else is an error, as how a word is read and what is allowed do not change. A new `defaultValue` drops the description of the one before. `undefined` is as left out: a default can be replaced below, not taken away, and `group: ''` is no group.
- **Where:** on that command and below it, never above or beside it. The nearest wins, property by property, and of two on one command the later.
- **A hidden option is still read** when it is typed. `hideFromHelp` also takes it out of Tab completion. `hideFromConfig` takes away its environment variable and config there; `false` further down brings them back. Where the command that declared the option hides it, `false` further down brings back the config alone: a variable is named by the declaring command.
- **A name** is the one `opts` has the option under. One the command has no option of, or a built-in `--help` or `--version`, does not compile, and where the types cannot say it, is an error when a command line is read.
- `getCommandOptions`, `findOption` and `defaultOf` give the option as it holds on the command, and `getOwnOptions(cmd)` those it declares. `cmd.options` holds them as declared.

An action that needs only the context of the run takes it alone with `onlyCtx`: `.setAction((ctx) => run(ctx.opts), { onlyCtx: true })`. A function outside the command takes `RunContextOf<typeof cmd>`, typed as the action's, or `RunContext`, which the context of any command is. `ctx.cmd` is the command as it is read (`ICommand`), with its subcommands and [plugins](#plugins) typed and `renderHelp()`.

A command has an action or subcommands, not both: `setAction()` on a command with subcommands throws, and so does adding a subcommand to a command with an action. A command without an action prints its help.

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

**Aliases** are those a command is given. The help lists the shortest of them in a column before the names, and all of them in the command's own help.

```ts
new Command('app').addCommand('install', (cmd) => cmd.setAliases('i', 'add'))
new Command('app').addCommand('i | add | install') // the same: the aliases, each before a |, then the name
```

**A default subcommand** runs a command line that names no subcommand, as if it were named: `app src` runs `app search src`. The help of the parent lists its arguments, options, description and examples, and `--help` and `--version` stay the parent's.

```ts
new Command('app')
  .addCommand('search', (cmd) => cmd.addArgument('[words...]').setHideFromHelp())
  .addCommand('index')
  .setDefaultCommand('search')
```

**A command made elsewhere** can be given to `.addCommand()` in place of the callback. It gets the name given, and is then as one made there: it inherits `--help` in place of its own.

```ts
const install = new Command('install').addArgument('<name>')
const cli = new Command('app').addCommand('install', install)
```

### Parsing and Execution

`parseArgv()` does not execute the action - it returns a result object:

```ts
const cli = new Command('tool')
  .addArgument('<input>')
  .addOption('-v, --verbose', { description: 'Verbose' })
  .setAction((input, opts) => {
    console.log(`Processing ${input}`)
  })

const result = cli.parseArgv(['file.txt', '-v'])

result.path // string[] - the names of the ancestors of the command, the root first
result.name // string   - command name
result.argv // string[] - the words as they were written, without the names of the subcommands
result.args // [string] - typed parsed arguments
result.opts // { verbose: true } - typed parsed options
result.errors // string[] | undefined - validation errors
result.optionAction // { name, action } | undefined - the option given whose action runs in place of the command
result.cmd // Command - the matched command instance

// Run the command when you're ready. It gives back what the action returned:
await result.execute()
```

`execute()` is a `Promise<unknown>`: an action may return anything, a value or a promise of one. The action of an option that returns a value gives that value.

`execute()` goes through these in order, and prints nothing of its own:

1. The action of the first option given that has one (`--help`, `--version`) runs, and the run is over. Errors do not prevent it.
2. A command line that is not valid rejects with `CommandLineError`, and the run is over.
3. The middleware runs, of the root first and down to the command, around
4. the action. A command without one prints its help.

`process.exitCode` is never read or set. `runCli(cli)`, for the entry file of a CLI, parses and executes: it logs an error in red, sets `process.exitCode` to 1 and throws nothing. `argv` is the words to parse, or a function that makes them of those of the process.

**Validation errors** are collected by `parseArgv()`, not thrown, and `execute()` rejects for them. To have them without a throw, look at `result.errors` first:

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

An option with an `action` runs it in place of the action of the command when the option is named on the command line and not negated (`--no-x`), also when the command line is invalid, as `--help` and `--version` do. A default or a value of a source does not run it. What it returns is what `execute()` gives. It applies to the command it was added on and to the commands below it, until one of them replaces the option.

```ts
const cli = new Command('tool')
  .addOption('-p, --print-config', { description: 'Print the config', action: ({ logger }) => logger.log(config) })
  .setAction(() => console.log('Running tool...'))
```

An option that does some work before the action is read in a middleware:

```ts
cli.addOption('-c, --clean', { description: 'Clean before running' }).addMiddleware(async (ctx, next) => {
  if (ctx.opts.clean) await clean()
  return next()
})
```

### Logger

`ctx.logger` is `cmd.logger`: `console`, or a logger of the same methods (`log`, `info`, `warn`, `error`, `debug`) set on the command or on an ancestor, with `setLogger` or `cmd.logger = ...`. The help, the version and the errors are printed with it too.

```ts
const cli = new Command('tool').setLogger(myLogger)
```

### Middleware

A middleware wraps the action of a command and of every command below it. `next()` runs what is inside and resolves to what the action returned. Not calling it ends the run.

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

Middleware does not run for the action of an option (`--help`), nor on an invalid command line: write what has to be around those around `execute()`. That of the root runs outermost, each command's in the order added. What a middleware throws leaves `execute()`.

**Replacing a built-in** - an option of your own with the long name of a built-in (`--help`, `--version`) replaces it, its action included, and its type replaces the built-in's. An option of your own may also take a built-in's short flag; the built-in then keeps only its long name:

```ts
const cli = new Command('server')
  .addOption('-v, --version <v>', { description: 'The version to deploy' }) // replaces -V, --version
  .addOption('-h, --host <addr>', { defaultValue: 'localhost' }) // --help keeps working, without -h
```

### Plugins

A plugin is a function of a command: it adds options and commands as anyone does, and returns the command. `use` applies it and returns what it returns, so the types of what it added follow. Written generic, over the plugins `P` of the command too, it adds to any command:

```ts
function verbose<A extends Arguments, O extends Options, S extends SubCommands, P extends Plugins>(
  cmd: Command<A, O, S, P>
) {
  return cmd.addOption('-v, --verbose', { description: 'Say more.' })
}

const cli = new Command('tool').use(verbose).setAction((opts) => {
  opts.verbose // boolean | undefined
})
```

What a plugin gives, it puts on the command with `addPlugin(name, object)`. That is `cmd.plugins.<name>` on that command and on every command below it, as `ctx.cmd.plugins` in an action, a middleware and the action of an option. A name that the command, one above it or one below it has is an error. The object is made when the plugin is used, so that no two commands share it.

A plugin that puts an object on the command says in `P` that the name must be free, and then does not compile where it is taken. One that needs another asks for it there, and does not compile where the other is not:

```ts
function greeter<
  A extends Arguments,
  O extends Options,
  S extends SubCommands,
  P extends Plugins & { greeter?: never },
>(cmd: Command<A, O, S, P>) {
  return cmd.addPlugin('greeter', { greet: () => `Hello from ${cmd.name}` })
}

type Greeting = { greeter: { greet: () => string } }

function shouter<
  A extends Arguments,
  O extends Options,
  S extends SubCommands,
  P extends Plugins & Greeting & { shouter?: never },
>(cmd: Command<A, O, S, P>) {
  return cmd.addPlugin('shouter', { shout: () => cmd.plugins.greeter.greet().toUpperCase() })
}

new Command('tool')
  .use(greeter)
  .use(shouter)
  .setAction((ctx) => ctx.logger.log(ctx.cmd.plugins.shouter.shout()), { onlyCtx: true })
```

The type of a subcommand has the plugins its parent had when it was added, so use a plugin before adding the commands that reach for it. One used later, and those of the parent of a command made elsewhere, are there at run time and not typed.

A plugin registers for the moments, which hold for its command and the commands below it. More than one has each in the order added:

- `beforeRead(() => {})` is called once, when the commands are complete: before the first `parseArgv` or `renderHelp` of any command of the tree. Those of the root are called first, then depth first. What it throws leaves `parseArgv` and `renderHelp`.
- `whenComplete(() => {})` is called once, after every `beforeRead` of the tree: for a check of all commands and options together. It adds nothing.
- `expand((given, taking) => given)` makes more of the options given on a command line before their values are made, as by putting what a named preset holds where it is named. Those of the ancestors are called first, each handed what the one before returned, and the command that takes the line. What it throws is an error of the command line.

### Completion

The plugin `completion()`, used on the root, has Tab complete the app in PowerShell and bash:

```ts
new Command('app').use(completion())
```

It adds `app completion powershell` and `app completion bash`, which print the script of that shell; their help says the line of the profile that loads it. The root is one that takes subcommands, without an action or arguments of its own.

The script asks the app at every Tab, by its name and its aliases, also where a function of the shell stands in front of the program. For the command that the words reach, it offers:

- its subcommands, by name, where one can be named. Not an alias, and none hidden from the help;
- for a word that starts with a dash, its long flags, own and inherited, and `--no-<long>` once `--no` is typed. None hidden from the help;
- the choices of an option, as the help shows them, after the option or `--long=`, and those of an argument.

With none of these the shell completes the files. Windows PowerShell 5.1 asks for nothing after `-` or `--` alone. Run by `runCli`, the app writes no error at a Tab and exits with 0, whatever fails.

Each Tab starts the app: what only an action needs is best imported in the action.

An app that prints a script of its own adds that of `plugins.completion.script('powershell')` to it. A plugin gives choices that are known only at run time by replacing `optionAsShown` of the help:

```ts
cmd.extendHelp((help) => {
  const asShown = help.optionAsShown.bind(help)
  help.optionAsShown = (option) => {
    return option.long === 'branch' ? { ...asShown(option), choices: branches() } : asShown(option)
  }
})
```

### Help Output

Help is auto-generated with ANSI color support, word wrapping, and section grouping.

```ts
const cli = new Command('my-tool')
  .setVersion('1.0.0') // -V, --version; with { short: 'v' }, -v
  .setDescription('A great CLI tool')
  .addArgument('<input>')
  .addOption('-v, --verbose', { description: 'Verbose output' })

// An example: what follows the command's name on the command line, and what it does. The help lists those of the
// command and of the commands below it last, each after the names from the root: 'my-tool in.txt -v'
cli.addExample('in.txt -v', 'Read in.txt, verbosely.')

// Render help string (with ANSI colors)
console.log(cli.renderHelp())

// Render plain text (no ANSI)
console.log(cli.renderHelp({ noColor: true }))
```

**Customize help rendering** via `.setHelpSettings()`:

```ts
cli.setHelpSettings({
  sortSubcommands: false,
  sortOptions: false,
  helpWidth: 120,
  recursive: true, // list every subcommand below, indented, with the alias path
  truncateOrWrap: 'truncate', // cut a line too long, ending in ' ...', in place of wrapping it
})
```

With `sortSubcommands`, the commands without a group come first, then the groups by name, each sorted by name.

The settings of a command reach the commands below it. For more than settings, `.extendHelp()` is called with the `Help` of each render, whose methods it may replace:

```ts
cli.extendHelp((help) => {
  help.styleTitle = (str) => str.toUpperCase()
})
```

The `Help` class exposes many styleable and overridable methods for full control over the output format:

| Method                      | Purpose                                     |
| --------------------------- | ------------------------------------------- |
| `optionAsShown(option)`     | The option as the help says it              |
| `styleTitle(str)`           | Style section headings ("Usage", "Options") |
| `styleUsage(str)`           | Style the usage line                        |
| `styleOptionTerm(str)`      | Style option flags                          |
| `styleSubcommandTerm(str)`  | Style subcommand entries                    |
| `styleArgumentTerm(str)`    | Style argument entries                      |
| `styleDescriptionText(str)` | Base style for all descriptions             |
| `formatItem(term, w, desc)` | Format a term/description pair with padding |
| `boxWrap(str, width)`       | Wrap text at whitespace to fit width        |

### Type Safety

The `Command` class tracks argument and option types through generics that update with each chained call. This means your action handler receives correctly typed parameters:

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

Invalid argument orderings (e.g., required after optional, anything after variadic) are caught at the **type level** - TypeScript will reject the code before it runs.

### Helpers

```ts
import {
  findCommand,
  findOption,
  getCommandOptions,
  parseOptionFlags,
  getCommandAncestors,
  getCommandAndAncestors,
} from '@bemoje/cli'

// Find a subcommand by name or alias
const sub = findCommand(cli, 'clone') // Command | undefined
const sub2 = findCommand(cli, 'cl') // also by an alias the command was given

// Find an option by name, short flag, or long flag
const opt = findOption(cli, 'verbose') // Option | undefined
const opt2 = findOption(cli, '-v') // by short flag
const opt3 = findOption(cli, '--verbose') // by long flag

if (sub) {
  // The options that apply to a command: its own and those it inherits
  getCommandOptions(sub) // Option[]

  // Navigate command hierarchy
  getCommandAncestors(sub) // parent commands (excluding self)
  getCommandAndAncestors(sub) // [self, parent, grandparent, ...]
}

// Parse raw flag syntax into components
parseOptionFlags('-o, --output <dir>')
// => { short: 'o', long: 'output', name: 'output', argName: 'dir' }
```
