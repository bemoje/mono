# @bemoje/cli-config

The config file of a CLI, as plugins: the config command, defaults of the options of its commands, and presets.

[![TypeScript](https://img.shields.io/badge/TypeScript-6-blue)](https://www.typescriptlang.org/) [![Module](https://img.shields.io/badge/Module-ESM-yellow)](https://nodejs.org/api/esm.html)

## Exports

<!-- EXPORTS_START generated, overwritten -->

- [**config**](./src/config.ts): The plugin of the root of a CLI with a config file: the command that tends to the file, and, when the app takes the defaults of the options from it, the value source that gives them. The file is read before the first command line is parsed, and what loading changes is written when a command runs, never by the help or the version. It is used before a command is added. When the app says so, each command that declares a configurable option takes presets of the config. Each of those without subcommands has `-p, --presets <names...>`, read where they are named, and `-s, --save-preset <name>`, which saves the options of the command line and runs nothing. It also adds the command of the presets to the root. A mistake in the config stops only the commands that it concerns, and never the help, the version or the config commands, of which `config check` lists every one.
- [**defaultsKeyOf**](./src/defaultsKeyOf.ts): What names a command among the defaults of a config: the names from the root, never an alias, as `'app index'`.
- [**joinWords**](./src/joinWords.ts): The words as one line, which is cut into the same words again: a word is in quotes where it has to be. Throws for a word that neither quote can hold.
- [**splitWords**](./src/splitWords.ts): The words of a line, cut at whitespace: of a preset, or of what is typed. A word that starts with a quote runs to the next same quote before whitespace or the end, and has all between them as it is. A quote elsewhere and a backslash are characters as any other. Throws for a word whose quote nothing closes.
- [**writtenWordsOf**](./src/writtenWordsOf.ts): The words of a line as they are written in it: one in quotes has them.

Types:

- [**CliWithConfig**](./src/types/CliWithConfig.ts): The root command of a CLI that took the config.
- [**ConfigMistake**](./src/types/ConfigMistake.ts): Something wrong in the content of a config, and where it is.
- [**ConfigPlugin**](./src/types/ConfigPlugin.ts): What the plugin of a config puts on the root.
- [**ConfigSettings**](./src/types/ConfigSettings.ts): What an app says of its config.
- [**PresetsOfLines**](./src/types/PresetsOfLines.ts): The presets of a command, by their lines. A preset is read where it is named, as if its words were typed on the command, and may name others.
- [**PresetsPlugin**](./src/types/PresetsPlugin.ts): The presets of a command as the config file has them, read at each call.
- [**PresetsSettings**](./src/types/PresetsSettings.ts): What an app says of its presets, each time of those of one command.

<!-- EXPORTS_END -->

## In an app

The smallest use: the user sets the defaults of the options of the app, and the app has the `config` command.

```ts
const cli = new Command('app')
  .use(config({ filepath, history: { dirpath: historyDirpath }, defaults: true }))
  .addOption('--color')
```

With presets:

```ts
const cli = new Command('app')
  .use(config({ filepath, history: { dirpath: historyDirpath, max: 50 }, defaults: true, presets: true }))
  .addCommand('search', (cmd) => addSearchOptions(cmd).setAction((opts) => search(opts)))
```

`config` is used on the root before a command is added: the compiler says so where not, and where the root has it already. It puts what it gives on the root, as `cmd.plugins.config` of each command, also as `ctx.cmd.plugins`.

The config is read before the first command line is parsed, and what loading changes is written when a command runs: never by the help or the version. Without a file it is an empty one: the file is made when something is saved to it, or by `config edit`. A whole CLI: [config.example.ts](./examples/config.example.ts).

The file holds `defaults` and `presets`, nothing else: what a user sets is an option of a command.

- **`isHelpOnly({ cmd, argv, opts })`:** whether the action of a run only prints help, for which nothing is written.
- **`store(kept)`:** wraps how the file is kept, a `ConfigStore` of [`@bemoje/config`](../config/README.md).
- **`upgrade(content, { cli })`:** makes a config of an earlier shape into that of now. `cli.plugins.config.withDefaultsOf(content, cmd, values)` moves values to the defaults of the options of a command.
- **`check(config, { cli })`:** what is wrong with what the schema allows, each a `{ place, problem }`, as `{ place: ['defaults', 'app search', 'dirs'], problem: 'Not that.' }`. It is handed only what has no mistake yet.
- **Commands of your own:** `cli.use(config(...)).use((cmd) => { cmd.plugins.config.command.addCommand(...); return cmd })`.

## A mistake in the config

It stops only what it concerns, with an error that names each entry. Every other command runs, with its own defaults in place.

| The mistake is in                                                  | It stops                                                                                                         |
| ------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------- |
| the defaults of a command                                          | that command, and each command below it that declares a configurable option itself, as it inherits those options |
| the presets of a command                                           | the same, as it has those presets too, and the `presets` commands                                                |
| neither, as a command that there is not, or a file that is no JSON | each command that declares a configurable option itself                                                          |

The help, the version and the `config` commands always run. The error of `Invalid config.` ends with the command that lists every mistake, `app config check`. The action of an option runs all the same: one that is to stop too throws what `ctx.cmd.plugins.config.errorFor(ctx.cmd)` gives. A part of `presets` under a command that there is not, or that takes none, is a mistake of no command. Nothing is written over a mistake in `presets` or one of no command, and a config of an earlier shape is moved whole or not at all.

## The config command

`config edit`, `path`, `check`, `history`, `restore <file>` and `reset`, and with `defaults`, `config defaults`. `restore` takes the path of a file, or the name of a copy as `history` lists it.

`check` lists every mistake of the file as it is, in its order, each with what it stops, and exits with 1 when there is one. It writes nothing: a config of an earlier shape is checked as it would be after its move. It also lists each preset that cannot be read or holds a value that the app refuses, and a default of `--presets` that names none: a preset stops what names it. A preset that one command cannot read and another can is listed only where that stops a run: else it is the error it is when typed.

```
defaults/app search/ext: Expected array, got 5 (stops app search)
presets/app search/old: The preset old cannot be read: Unknown option --gone (stops only a command line that names it)
```

## Defaults

With `defaults: true` the user sets the default of any option of any command:

```json
{ "defaults": { "app search": { "ext": ["ts"], "lineNumbers": true } } }
```

- **Keys:** a command as it is typed from the root, never an alias (`defaultsKeyOf(cmd)`), then its options, its own and those it inherits, by the name `opts` has them under.
- **The nearest part wins:** a command has what its own part sets, else what the nearest command above it sets, up to the one that declared the option, else the app's default. So what a part sets holds below it until one sets it again: `{ "app": { "debug": false }, "app index": { "debug": true } }`.
- **Configurable:** every option but a builtin one, one with an `action`, one with `hideFromConfig`, and one named as a property that every object has (`--to-string`). An argument never is.
- **A setting that the command line is not to show** is an option with `hideFromHelp: true`: left out of the help, and configurable as any other.
- **[Overridden](../cli/README.md#subcommands) options:** where `hideFromConfig` is on, the part of the command may not hold the option, and the app's default holds there and below, whatever the config and the presets say. `false` further down brings it back, also where the declaring command hides it: the parts from there down may hold it. A `defaultValue` overridden on a command is the app's default there, which a part still goes before, also one above.
- **Checked** as if typed: an unknown command or option, a value that is none of the choices, or one the option refuses, is an invalid config.
- **Order:** the config is the value source `config` of [`@bemoje/cli`](../cli/README.md): what is typed goes first, then the sources added before it, then the config, then the app's default. The help shows what holds, and says `from config`.
- **Variables:** an app that uses `env` of `@bemoje/cli/env` before `config` has one for each configurable option, which goes before the config. A comma always parts a list in a variable.
- **A list that adds to its default** (`addsToDefault`) is whole in the config: add a line to add to it, delete one to take it out. So that one entry does not wipe the app's list unseen, the config holds each such list: under the command that declared it, and under one below where another default holds than the one written above it, as where it is overridden. Where neither that part nor one above sets it, it is written with the app's list when the config is written anyway (made new, `config reset`, a command that keeps it filled in) and before `config edit` opens it, never by the help, the version or `config check`. `[]` stays empty. What a later version of the app adds does not reach a list that is written.
- **Only what the user sets is in the file, and those lists.** `config defaults` prints every default that holds without the variables, to paste from. The schema beside the file has the app's defaults, for the editor.

## Presets

With `presets`, a preset is options with their values, saved by name under the command that it is of:

```json
{ "presets": { "app search": { "ts": "--ext ts tsx", "docs": "--presets ts --filepath docs" } } }
```

- **Commands:** each that declares a configurable option itself takes presets, but not `config` and those below it. When another plugin adds the only such option of a command, use that plugin before `config`, or the command does not get `-p` and `-s`. `-p` and `-s` are options of each of them that has no subcommands; anywhere else they are unknown options.
- **Keys:** those of `defaults`. A command has its own presets and those of each command above it, as it has their options. Of one name the nearest wins.
- **Names:** no whitespace, no `-` first, and not `__proto__`.
- **`-p, --presets <names...>`:** a preset is read where it is named, as if its words were typed on the command that names it. So the later one wins, a list only grows, and `--no-<long>` turns off what a preset turned on. One from above is read with the options of the command below: a word that command does not take is an error that names the preset.
- **The default of `--presets`:** with `defaults`, the names that a run starts from when none is named, set in the part of a command that has `-p`. In that of one with subcommands it is a mistake, and the error says where it may be. With [`env`](../cli/README.md#options) it is also the variable of the command (`APP_SEARCH_PRESETS`).
- **`-s, --save-preset <name>`:** saves the options of the command line and its arguments under the command that runs, and runs nothing. The options of the root, such as `--debug`, are left out below it, and one that a preset may not hold is refused.
- **Hidden options:** a preset that is named and holds an option that is [hidden from the config](../cli/README.md#subcommands) on the command is an error that names it. Of one that the default of `--presets` names, that option is left out.
- **Nesting:** a preset may name others with `--presets`. One that names itself is an error that says the chain.
- **Lines:** a saved line names each option by its long flag. A word with whitespace is in quotes, and a backslash is a character as any other. A preset holds the configurable options of a command and their values, and words that the command takes as arguments, which come after those typed: anything else is an error that names the preset.
- **The `presets` command:** lists them, by command. `set <name> <words...>` saves one and `remove <name>` removes one that nothing of its command or below it names. Both take `-c, --command <name>`, one word: the names of the command below the root, as `-c "db migrate"`, or the name of the root. It goes before or after the name of `remove`, and before that of `set`. Left out, it is the default command of the root, else the root.

The app says what more holds, each time of the presets of one command: `presets: { hintFor, assertSavable, assertValues, readsEveryPreset }`.

- **`hintFor(word, cmd)`:** what to write in place of a word of a preset that cannot be read, such as an option that is gone.
- **`assertSavable(given, cmd)`:** throws for what the app will not save.
- **`assertValues(given, cmd)`:** throws for a value of a preset that the command refuses as it runs: `config check` lists the preset.
- **`readsEveryPreset(cmd)`:** whether the command reads every preset as it runs, as by `assertValid`: `config check` then says that one that cannot be read stops it.

`ctx.cmd.plugins.config.presetsOf(cmd)` gives the presets of a command to the app, once the app has all its commands and options. Each member reads the file at each call; `ofLines(lines)` gives the same by lines that are handed in, for one reading of them, as a prompt needs.

- **`lines`:** the line of each preset that the command has, by its name.
- **`assertValid()`:** checks every preset of the command, for an app that fails at its start.
- **`expand(given)`:** for an app that reads words itself, such as in a prompt: reads the presets into what `readOptions(splitWords(text), options, { wholeWords: true })` gave.
- **`read(what, line)`:** reads a line as that of a preset.

A config whose presets are one list by name, of one command, is moved as it loads where `upgrade` says of which: `cli.plugins.config.withPresetsOf(content, cli.commands.search)`.
