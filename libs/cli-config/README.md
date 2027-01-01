# @bemoje/cli-config

The config file of a CLI, as add-ons: the config command, defaults of the options of its commands, and presets.

[![TypeScript](https://img.shields.io/badge/TypeScript-6-blue)](https://www.typescriptlang.org/) [![Module](https://img.shields.io/badge/Module-ESM-yellow)](https://nodejs.org/api/esm.html)

## Exports

<!-- EXPORTS_START generated, overwritten -->

- [**CliConfig**](./src/CliConfig.ts): The config file of a CLI, with what it takes of the features: the config command, defaults of the options of its commands, and presets. The root command takes it as an add-on, and the command whose options the presets hold takes that of the presets. With a config that is not valid, the help, the version, the config commands and those said to work without it do, on the defaults of the app, and every other command fails with what is wrong with it.
- [**Presets**](./src/Presets.ts): The presets of a config: options of one command with their values, saved by name. A preset is read where it is named, as if its words were typed there, and may name others. The default of `--presets` names those that a run starts from when none is named.
- [**defaultsKeyOf**](./src/defaultsKeyOf.ts): What names a command among the defaults of a config: the names from the root, never an alias, as `'app index'`.
- [**joinWords**](./src/joinWords.ts): The words as one line, which is cut into the same words again: a word is in quotes where it has to be. Throws for a word that neither quote can hold.
- [**splitWords**](./src/splitWords.ts): The words of a line, cut at whitespace: of a preset, or of what is typed. A word that starts with a quote runs to the next same quote before whitespace or the end, and has all between them as it is. A quote elsewhere and a backslash are characters as any other. Throws for a word whose quote nothing closes.
- [**writtenWordsOf**](./src/writtenWordsOf.ts): The words of a line as they are written in it: one in quotes has them.

Types:

- [**PresetsConfig**](./src/types/PresetsConfig.ts): The presets of a config: the line of each by its name.
- [**PresetsSettings**](./src/types/PresetsSettings.ts): What an app says of its presets.

<!-- EXPORTS_END -->

## In an app

The smallest use: the user sets the defaults of the options of the app, and the app has the `config` command.

```ts
const config = new CliConfig({ filepath, history: { dirpath: historyDirpath }, defaults: true })

const cli = new Command('app').addOption('--color').use(config.addOn)
```

With settings of its own, for what is no option of a command, and presets:

```ts
const config = new CliConfig({
  filepath,
  settings: { maxResults: Type.Integer({ default: 0 }) }, // the app's own
  history: { dirpath: historyDirpath, max: 50 },
  defaults: true,
  presets: {},
})

const cli = new Command('app')
  .addCommand('search', (cmd) => addSearchOptions(cmd).use(config.presets.addOn).setAction(search))
  .use(config.addOn) // the commands config and presets, and the defaults
```

`config.file.load()` is typed: the settings, and `defaults` and `presets` when the app takes them. With `defaults`, `upgrade` or `check`, the file is there once the commands are complete: in an action, or after the help is rendered. A whole CLI: [CliConfig.example.ts](./examples/CliConfig.example.ts).

- **`store(kept)`:** wraps how the file is kept, a `ConfigStore` of [`@bemoje/config`](../config/README.md).
- **`upgrade(content, { cli, presets })`:** makes a config of an earlier shape into that of now. It runs while the config loads, so it hands `presets` the config to read by.
- **`check(config, { cli })`:** what is wrong with a config that the schema allows, a line each with where it is. Any makes the config invalid.
- **An invalid config:** the help, the version and the `config` commands work, on the defaults of the app. Every other command fails with what is wrong.
- **A command that needs no config,** such as one that a shell profile runs, takes `cmd.use(config.worksWithoutConfig)`: it and those below it work too.
- **Commands of your own:** `cli.use((cmd) => { cmd.commands.config.addCommand(...); return cmd })`.

## The config command

`config edit`, `path`, `history`, `restore <file>` and `reset`, and with `defaults`, `config defaults`. `restore` takes the path of a file, or the name of a copy as `history` lists it.

## Defaults

With `defaults: true` the user sets the default of any option of any command:

```json
{ "defaults": { "app search": { "ext": ["ts"], "lineNumbers": true } } }
```

- **Keys:** a command as it is typed from the root, never an alias (`defaultsKeyOf(cmd)`), then its options by the name `opts` has them under.
- **Configurable:** every option but a builtin one, one with an `action`, one with `hideFromConfig`, and one named as a property that every object has (`--to-string`). An argument never is.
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

The app says what more holds: `presets: { hintFor, assertSavable }`.

- **`hintFor(word)`:** what to write in place of a word of a preset that cannot be read, such as an option that is gone.
- **`assertSavable(given)`:** throws for what the app will not save.
- **`config.presets.assertValid()`:** checks every preset, for an app that fails at its start.

An app that reads words itself, such as in a prompt, uses the same functions: `readOptions(splitWords(text), config.presets.options, { wholeWords: true })`, then `config.presets.expand(given)`, then `optionValuesOf`.
