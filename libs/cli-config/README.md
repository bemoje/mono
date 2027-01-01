# @bemoje/cli-config

The config command of a CLI, and presets of the options of its commands, kept in its config file.

[![TypeScript](https://img.shields.io/badge/TypeScript-6-blue)](https://www.typescriptlang.org/) [![Module](https://img.shields.io/badge/Module-ESM-yellow)](https://nodejs.org/api/esm.html)

## Exports

<!-- EXPORTS_START generated, overwritten -->

- [**Presets**](./src/Presets.ts): The presets of a config: options with their values, saved by name, and a default preset that every run starts from. A preset is read where it is named, as if its words were typed there, and may name others.
- [**addPresetOptions**](./src/addPresetOptions.ts): Gives a command the options of its presets: `-p, --presets <names...>`, whose presets are read where they are named, after the default preset, and `-s, --save-preset <name>`, which saves the options of the command line and runs nothing.
- [**configCommand**](./src/configCommand.ts): Makes the config command of a CLI, for a config file that keeps a history: its subcommands open the file in a text editor, print where it is, list the copies of earlier configs, replace it with one of them or another file, and reset it to the defaults. Add it to the CLI as a command made elsewhere, with subcommands of the app's own when it has any. It then inherits the options and the logger of the CLI. `filepath` is that of the config file, and `historyDirpath` the directory of its history.
- [**joinWords**](./src/joinWords.ts): The words as one line, which is cut into the same words again: a word is in quotes where it has to be. Throws for a word that neither quote can hold.
- [**presetSettings**](./src/presetSettings.ts): The settings of the presets, to spread into the object schema of the config of an app.
- [**presetsCommand**](./src/presetsCommand.ts): Makes the command of the presets of a CLI: it lists them, and its subcommands set and remove one, and set, clear or print the default preset. Add it to the CLI as a command made elsewhere.
- [**splitWords**](./src/splitWords.ts): The words of a line, cut at whitespace: of a preset, or of what is typed. A word that starts with a quote runs to the next same quote before whitespace or the end, and has all between them as it is. A quote elsewhere and a backslash are characters as any other. Throws for a word whose quote nothing closes.
- [**writtenWordsOf**](./src/writtenWordsOf.ts): The words of a line as they are written in it: one in quotes has them.

Types:

- [**PresetsConfig**](./src/types/PresetsConfig.ts): The presets of a config: the line of each by its name, and the line that every run starts from.
- [**PresetsConfigFile**](./src/types/PresetsConfigFile.ts): Where the presets are kept: any config file whose schema has their settings is one.

<!-- EXPORTS_END -->

## The config command

`configCommand` edits the config file, says where it is, lists its history, restores a copy and resets it. The app says where the file and its history are:

```ts
const configFile = createConfigFile(Schema, filepath, { history: { dirpath: historyDirpath } })
cli.addCommand('config', configCommand(configFile, { filepath, historyDirpath }))
```

`restore <file>` takes the path of a file, or the name of a copy as `history` lists it.

A config file of parts of your own is a `ConfigFile` of [`@bemoje/config`](../config/README.md), with a history:

```ts
const configFile = new ConfigFile({
  store: new JsonFileStore(filepath),
  validator: new TypeBoxValidator(Schema),
  history: new DirectoryHistory(historyDirpath),
})
```

`history` lists the copies also when the config cannot be loaded: for an error whose `cause` is a `SyntaxError`, or whose name is `SchemaValidationError`. Any other error of a part of your own it throws.

## Presets

A preset is options of a command with their values, saved by name in the config file of the app. The default preset has no name: every run starts from it.

```json
{
  "presets": { "ts": "--ext ts tsx", "docs": "--presets ts --filepath docs" },
  "defaultPreset": "--line-numbers"
}
```

- **Config keys:** `presets`, a line by name (no whitespace, no `-` first, and not `__proto__`), and `defaultPreset`, a line.
- **`-p, --presets <names...>`:** a preset is read where it is named, as if its words were typed there. The default preset is read first. So the later one wins, a list only grows, and `--no-<long>` turns off a flag that a preset turned on.
- **`-s, --save-preset <name>`:** saves the options of the command line, and runs nothing. An option that a preset may not hold is left out when it is of a command above, as `--debug`, and refused otherwise.
- **Nesting:** a preset, and the default preset, may name others with `--presets`. One that names itself, directly or through others, is an error that says the chain.
- **Lines:** a saved line names each option by its long flag, also where the short one is typed. A word with whitespace is in quotes, and a backslash is a character as any other. A preset holds only options and their values: anything else is an error that names the preset.
- **The `presets` command:** lists them. `set <name> <words...>` saves one, `remove <name>` removes one that no other names, and `default [words...]` sets or prints the default preset, which `--clear` empties.

### In an app

```ts
const Schema = Type.Object({ ...presetSettings /* and the settings of the app */ })
const presets = new Presets(configFile, { options, command: 'app presets' })
addPresetOptions(searchCommand, presets) // adds -p and -s, and reads the presets
cli.addCommand('p | presets', presetsCommand(presets))
```

- **`options`:** those a preset may hold, without `--presets`.
- **`hintFor(word)`:** what to write in place of a word of a preset that cannot be read, such as an option that is gone.
- **`assertSavable(given)`:** throws for what the app will not save.
- **`presets.assertValid()`:** checks every preset, for an app that fails at its start.

A whole CLI: [addPresetOptions.example.ts](./examples/addPresetOptions.example.ts).

An app that reads words itself, such as in a prompt, uses the same functions: `readOptions(splitWords(text), command.options, { wholeWords: true })`, then `presets.expand(given)`, then `optionValuesOf`. It shows the errors of `readOptions` and what `expand` throws: a name that is no preset reads the same in both.
