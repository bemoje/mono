# @bemoje/cli-config

The config file of a CLI, as add-ons: the config command, defaults of the options of its commands, and presets.

[![TypeScript](https://img.shields.io/badge/TypeScript-6-blue)](https://www.typescriptlang.org/) [![Module](https://img.shields.io/badge/Module-ESM-yellow)](https://nodejs.org/api/esm.html)

## Exports

<!-- EXPORTS_START generated, overwritten -->

- [**config**](./src/config.ts): The add-on of the root of a CLI with a config file: the command that tends to the file, the defaults of the options when the app takes them, and the command of the presets when a command below takes those. The file is loaded before the first word is read. With one that is not valid, the help, the version, the config commands and those that work without it do, on the defaults of the app, and every other command fails with what is wrong with it.
- [**defaultsKeyOf**](./src/defaultsKeyOf.ts): What names a command among the defaults of a config: the names from the root, never an alias, as `'app index'`.
- [**joinWords**](./src/joinWords.ts): The words as one line, which is cut into the same words again: a word is in quotes where it has to be. Throws for a word that neither quote can hold.
- [**presets**](./src/presets.ts): The add-on of the command whose options the presets hold: `-p, --presets <names...>`, whose presets are read where they are named, and `-s, --save-preset <name>`, which saves the options of the command line and runs nothing. A preset may name others, and the default of `--presets` names those that a run starts from when none is named. One command of a CLI takes it, and the root takes the config.
- [**presetsOf**](./src/presetsOf.ts): The presets of the CLI of the command, which are there once its commands are complete.
- [**splitWords**](./src/splitWords.ts): The words of a line, cut at whitespace: of a preset, or of what is typed. A word that starts with a quote runs to the next same quote before whitespace or the end, and has all between them as it is. A quote elsewhere and a backslash are characters as any other. Throws for a word whose quote nothing closes.
- [**withDefaultsOf**](./src/withDefaultsOf.ts): The content of a config with the values as defaults of the options of the command, as a setting of an earlier shape is moved to the option that took its place. A value that is undefined or the default of the app is left out, and one that the content has already wins. A wrong value is moved as it is, and defaults that are no object are left: the check of the config tells of both.
- [**worksWithoutConfig**](./src/worksWithoutConfig.ts): An add-on of a command that does not need the config: it and those below it run also with one that is not valid, on the defaults of the app.
- [**writtenWordsOf**](./src/writtenWordsOf.ts): The words of a line as they are written in it: one in quotes has them.

Types:

- [**ConfigSettings**](./src/types/ConfigSettings.ts): What an app says of its config.
- [**PresetsOfCommand**](./src/types/PresetsOfCommand.ts): The presets of a CLI, by the lines that it was made with. A preset is read where it is named, as if its words were typed there, and may name others.
- [**PresetsSettings**](./src/types/PresetsSettings.ts): What an app says of its presets.

<!-- EXPORTS_END -->

## In an app

The smallest use: the user sets the defaults of the options of the app, and the app has the `config` command.

```ts
const cli = new Command('app')
  .addOption('--color')
  .use(config({ filepath, history: { dirpath: historyDirpath }, defaults: true }))
```

With presets, on the command whose options they hold:

```ts
const cli = new Command('app')
  .addCommand('search', (cmd) => addSearchOptions(cmd).use(presets()).setAction(search))
  .use(config({ filepath, history: { dirpath: historyDirpath, max: 50 }, defaults: true })) // config and presets
```

The config is loaded before the first word is read. Without a file it is an empty one: the file is made when something is saved to it, or by `config edit`. A whole CLI: [config.example.ts](./examples/config.example.ts).

The file holds `defaults` and `presets`, nothing else: what a user sets is an option of a command.

- **`store(kept)`:** wraps how the file is kept, a `ConfigStore` of [`@bemoje/config`](../config/README.md).
- **`upgrade(content, { cli })`:** makes a config of an earlier shape into that of now. `withDefaultsOf(content, cmd, values)` moves values to the defaults of the options of a command.
- **`check(config, { cli })`:** what is wrong with a config that the schema allows, a line each with where it is. Any makes the config invalid.
- **An invalid config:** the help, the version and the `config` commands work, on the defaults of the app. Every other command fails with what is wrong.
- **A command that needs no config,** such as one that a shell profile runs, takes `cmd.use(worksWithoutConfig)`: it and those below it work too.
- **Commands of your own:** `cli.use(config(...)).use((cmd) => { cmd.commands.config.addCommand(...); return cmd })`.

## The config command

`config edit`, `path`, `history`, `restore <file>` and `reset`, and with `defaults`, `config defaults`. `restore` takes the path of a file, or the name of a copy as `history` lists it.

## Defaults

With `defaults: true` the user sets the default of any option of any command:

```json
{ "defaults": { "app search": { "ext": ["ts"], "lineNumbers": true } } }
```

- **Keys:** a command as it is typed from the root, never an alias (`defaultsKeyOf(cmd)`), then its options by the name `opts` has them under.
- **Configurable:** every option but a builtin one, one with an `action`, one with `hideFromConfig`, and one named as a property that every object has (`--to-string`). An argument never is.
- **A setting that the command line is not to show** is an option with `hideFromHelp: true`: left out of the help, and configurable as any other.
- **Checked** as if typed: an unknown command or option, a value that is none of the choices, or one the option refuses, is an invalid config.
- **Order:** command line, then environment, then config, then the app's default. The help shows what holds.
- **Only what the user sets is in the file.** `config defaults` prints every default that holds now, to paste from. The schema beside the file has the app's defaults, for the editor.

## Presets

A preset is options of one command with their values, saved by name:

```json
{ "presets": { "ts": "--ext ts tsx", "docs": "--presets ts --filepath docs" } }
```

- **Names:** no whitespace, no `-` first, and not `__proto__`.
- **`-p, --presets <names...>`:** a preset is read where it is named, as if its words were typed there. So the later one wins, a list only grows, and `--no-<long>` turns off what a preset turned on.
- **The default of `--presets`:** with `defaults`, the names that a run starts from when none is named.
- **`-s, --save-preset <name>`:** saves the options of the command line, and runs nothing. An option that a preset may not hold is left out when it is of a command above, as `--debug`, and refused otherwise.
- **Nesting:** a preset may name others with `--presets`. One that names itself is an error that says the chain.
- **Lines:** a saved line names each option by its long flag. A word with whitespace is in quotes, and a backslash is a character as any other. A preset holds the configurable options of its command and their values: anything else is an error that names the preset.
- **The `presets` command:** lists them. `set <name> <words...>` saves one, `remove <name>` removes one that nothing else names.

The app says what more holds: `presets({ hintFor, assertSavable })`.

- **`hintFor(word)`:** what to write in place of a word of a preset that cannot be read, such as an option that is gone.
- **`assertSavable(given)`:** throws for what the app will not save.

With any command of the CLI, once its commands are complete, `presetsOf(cmd)` gives its presets. Their lines are read from the file once, or handed in: `presetsOf(cmd, lines)`.

- **`lines`:** the line of each preset by its name.
- **`assertValid()`:** checks every preset, for an app that fails at its start.
- **`expand(given)`:** for an app that reads words itself, such as in a prompt: reads the presets into what `readOptions(splitWords(text), options, { wholeWords: true })` gave.
- **`read(what, line)`:** reads a line as that of a preset.
