# @bemoje/cli-config

A config file for the command-line apps that you build with [`@bemoje/cli`](../cli/README.md). Your users set the defaults of the options in it and save presets, and your app gets commands that open, check and restore the file.

[![TypeScript](https://img.shields.io/badge/TypeScript-6-blue)](https://www.typescriptlang.org/) [![Module](https://img.shields.io/badge/Module-ESM-yellow)](https://nodejs.org/api/esm.html)

```ts
import { Command, runCli } from '@bemoje/cli'
import { config } from '@bemoje/cli-config/config'
import os from 'node:os'
import path from 'node:path'

const dirpath = path.join(os.homedir(), '.app')

const cli = new Command('app')
  .use(
    config({
      filepath: path.join(dirpath, 'config.json'),
      history: { dirpath: path.join(dirpath, 'history') },
      defaults: true,
      presets: true,
    })
  )
  .addCommand('search', (cmd) =>
    cmd
      .addArgument('[words...]')
      .addOption('--depth <n>', { type: 'number', defaultValue: 1 })
      .addOption('--ext [exts...]')
      .setAction((words, opts) => console.log(words, opts.depth, opts.ext))
  )

await runCli(cli)
```

A user can then write this into the config file:

```json
{
  "defaults": { "app search": { "depth": 3 } },
  "presets": { "app search": { "docs": "--depth 5 --ext md txt" } }
}
```

- `app search foo` runs with a depth of 3, which is now the default of `--depth`.
- `app search foo --presets docs` runs as if the user typed `app search foo --depth 5 --ext md txt`.

## Exports

<!-- EXPORTS_START generated, overwritten -->

- [**config**](./src/config.ts): The plugin that gives an app a config file, in which the user sets the defaults of options and saves presets. Use it on the root, before you add a command.
- [**defaultsKeyOf**](./src/defaultsKeyOf.ts): Get the key that a command has in a config file: its name after the names of the commands above it, such as `'app search'`. The file has the defaults and the presets of the command under this key.
- [**joinWords**](./src/joinWords.ts): Join words into one line that `splitWords` cuts into the same words again. Use it to save a command line as text.
- [**splitWords**](./src/splitWords.ts): Cut a line into words at whitespace, such as the line of a preset or a command line that is typed in a prompt.
- [**writtenWordsOf**](./src/writtenWordsOf.ts): Cut a line into words as `splitWords` does, but leave the quotes around each word. Use it for a line that is still being typed: a quote that is not closed is no error.

Types:

- [**CliWithConfig**](./src/types/CliWithConfig.ts): The root command of an app that uses the `config` plugin. The functions that an app passes in its {@link ConfigSettings}, to upgrade a config or to check it, get it in their second parameter.
- [**CommandPresets**](./src/types/CommandPresets.ts): The presets that one command can use: the presets that the config file has for the command, and for the commands above it.
- [**ConfigApi**](./src/types/ConfigApi.ts): What the `config` plugin offers to other code: its command, the config file, and the presets of each command. Every command of the app has it among its plugins, under the name `'config'`.
- [**ConfigMistake**](./src/types/ConfigMistake.ts): A mistake in the content of a config, and its place. The command `config check` lists it, and it is in the error of each command that it stops.
- [**ConfigSettings**](./src/types/ConfigSettings.ts): The settings of the `config` plugin: where the config file is, what the user can set in it, and how the app checks it.
- [**PresetParser**](./src/types/PresetParser.ts): Turns the presets of one command into the options and arguments that they stand for. A preset is a line of options and arguments under a name, such as `--ext ts tsx` under the name `'ts'`. A line may name other presets with `--presets`.
- [**PresetsSettings**](./src/types/PresetsSettings.ts): What an app adds to the presets in its config: a hint for an error, and checks of its own. Each function gets the command that the preset is used on.

<!-- EXPORTS_END -->

## Installation

```bash
npm install @bemoje/cli-config @bemoje/cli
```

## Usage

`config` is a plugin of `@bemoje/cli`. Use it on the root of the app, before you add a command: after that, it does not compile. [The README of `@bemoje/cli`](../cli/README.md#plugins) explains what a plugin is, and the moments at which it does its work.

These words are used here:

- A **section** is what the config file has for one command, in `defaults` or in `presets`. Its key is the name of the command after the names of the commands above it, such as `app search`. `defaultsKeyOf(cmd)` gives the key.
- A **configurable** option can be set in the config file and in a preset. Every option is, except a built-in one, one with an `action`, one with `hideFromConfig`, and one whose name every JavaScript object has as a property, such as `--to-string`.
- A **preset** is a line of options and arguments that is saved under a name.

The config file is read when the app has all its commands and options, before the first command line is parsed. When there is no file, the config is empty. The file is created when something is saved to it, such as a preset, or by `config edit`.

A full app is in [config.example.ts](./examples/config.example.ts).

### How a value is found

An option gets its value from the first of these that has one:

1. **What the user typed.** When an option with one value is typed twice, the later value wins.
2. **A preset** that the user named with `--presets`. When the user names none, these are the presets that the default of `--presets` names.
3. **The config.** The section of the command is looked at first, then the sections of the commands above it, up to the command that declares the option.
4. **The default of the app**, which is the `defaultValue` of the option.

**The place of a preset** on the command line is the one exception. Its options count as if they were typed where the preset is named, and the later value wins: `--presets docs --depth 9` has a depth of 9, but `--depth 9 --presets docs` has the depth of the preset.

**An environment variable** of the plugin [`env`](../cli/README.md#environment-variables) comes between a preset and the config. For this, use `env` before `config`.

**An option with a list** gets all the values of the command line and of the presets together: `--presets docs --ext ts` has `md`, `txt` and `ts`. These replace a list in the config.

**A list that adds to its default** (`addsToDefault`) also has the values that were not typed. The list in the config replaces the default of the app, so a user can take an item out of it. Variables and the command line add to that list. [Lists that add to their default](#lists-that-add-to-their-default) says how such a list gets into the file.

## Defaults

With `defaults: true`, the user can set the default of every configurable option:

```json
{
  "defaults": {
    "app": { "debug": false },
    "app search": { "ext": ["ts"], "lineNumbers": true, "debug": true }
  }
}
```

- The name of an option is the name that it has in `opts`: `lineNumbers` for `--line-numbers`.
- The section of a command can also set the options that the command inherits. What a section sets holds for the commands below it too, until a section nearer to them sets it again. Here `debug` is on for `app search` and off for the other commands.
- A value is checked as if the user typed it. A command or an option that does not exist, or a value that is not valid, is a [mistake](#mistakes-in-the-config).
- The help shows the value with its source: `(default: 3 from config)`.
- `config defaults` prints the default that each option has now, without the environment variables. Copy from it into the file.
- A JSON Schema is saved beside the file. With it, an editor describes the options and completes their names, and shows the defaults of the app.

For a setting that should not be in the help, declare an option with `hideFromHelp: true`. It is configurable like any other.

### Lists that add to their default

When a config file exists, each list that adds to its default is written into it, with the default of the app. The user then sees the whole list, and adds or removes a line. An empty list stays empty. When a later version of the app has more items in its default, they do not reach a list that is in the file already.

The list is written under the command that declares the option. It is also written under a command below it whose default differs from the default of the command above, because it was overridden. A list that a section already sets is not written again, on its command or below it.

This happens when a command runs, on `config reset`, and before `config edit` opens the file. It never happens for the help, the version or `config check`.

### Options that a command overrides

[`overrideOption`](../cli/README.md#subcommands) changes an option on one command and the commands below it. The config follows:

- With `hideFromConfig: true`, the section of the command cannot set the option. The command and the commands below it use the default of the app, also when a section above sets the option. No preset can set the option there.
- With `hideFromConfig: false` on a command further down, the option is configurable again from there down. This also works for an option that is hidden where it is declared.
- A `defaultValue` is the default of the app on that command. A section of the config still wins over it, also the section of a command above.

## Presets

With `presets`, the user saves options and arguments under a name:

```json
{ "presets": { "app search": { "ts": "--ext ts tsx", "docs": "--presets ts --depth 5 notes" } } }
```

### Which commands take presets

- A command takes presets when it declares a configurable option itself: presets can then be saved for it. An option that another plugin adds in `onSetup` or `onCommandsAdded` counts too. The command `config` and its subcommands do not take presets.
- A command can use the presets that are saved for it, and the presets of the commands above it. When two have the same name, the preset nearest to the command is used.
- Each command that takes presets and has no subcommands gets the options `-p, --presets <names...>` and `-s, --save-preset <name>`. On any other command, these options are unknown. A command with subcommands has presets only for the commands below it.

### Use a preset

`-p, --presets <names...>` adds the options of a preset to the command line, at the place where the preset is named:

- An option that is typed later wins, a list gets longer, and `--no-<long>` turns off what a preset turned on.
- The arguments of a preset come after the typed arguments.
- A preset can name other presets with `--presets`. A preset that names itself, also through another preset, is an error.
- A preset is parsed with the options of the command that it is used on. When a preset of a command above has an option that this command does not have, the error names the preset and the option.
- A preset can also hold an option that is [hidden from the config](#options-that-a-command-overrides) on this command. That is an error when the preset is typed. When the preset comes from the default of `--presets`, the option is left out.

**The default of `--presets`** names the presets that a command uses when the user names none. It needs `defaults: true`, and is set like any other default: `{ "defaults": { "app search": { "presets": ["docs"] } } }`. It is a mistake in the section of a command with subcommands, and the error says where it can be set. With `env`, the variable is `APP_SEARCH_PRESETS`.

### Save a preset

`-s, --save-preset <name>` saves the options and the arguments of the command line, and runs nothing:

```
$ app search notes --ext md -s docs
Saved the preset docs: notes --ext md
```

- The preset is saved for the command of the command line. Each option is written with its long flag. Presets that the command line names stay names.
- On a command below the root, the options of the root are left out, such as `--debug`.
- An option that is not configurable cannot be saved, and neither can an argument that the command does not take. Both are errors.
- A name has no whitespace, does not start with a dash, and is not `__proto__`.

The command `presets` does the same for any command, and it changes the presets that are there:

- `presets` lists the presets, by command.
- `presets set <name> <words...>` saves a preset. A preset of that name is replaced.
- `presets remove <name>` removes a preset. It is an error while another preset or the default of `--presets` names it.

Both have the option `-c, --command <name>`, for the command that the preset is saved for. Its value is one item with the names of the command below the root, such as `-c "db migrate"`, or the name of the root. Without it, the command is the default command of the root, or the root itself. For `set`, type the option before the name of the preset.

**In the file**, a preset is one line. It is cut into words at whitespace, so a value with whitespace has quotes around it: `--text 'two words'`. A backslash is an ordinary character, but JSON needs it twice: `"--dir C:\\files"`. `splitWords` cuts such a line into words, and `joinWords` writes one.

### What the app adds

Pass an object in place of `true` to add checks of your own. Each function gets the command that the preset is used on, and all of them may be left out:

```ts
presets: {
  hintFor: (item, cmd) => (item === '--type' ? 'Use --ext.' : undefined),
  assertSavable: ({ options, args }, cmd) => {
    if (!options.length) throw new Error('A preset needs an option.')
  },
}
```

| Function                    | Use it to                                                                                                                                           |
| --------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| `hintFor(item, cmd)`        | add a last line to the error of a preset that cannot be parsed, such as the new name of an option. `item` is the flag or the argument that is wrong |
| `assertSavable(input, cmd)` | stop a preset from being saved, by throwing                                                                                                         |
| `assertValues(input, cmd)`  | let `config check` list a preset with a value that the action of the command does not allow, by throwing                                            |
| `parsesEveryPreset(cmd)`    | tell `config check` that the command calls `assertValid` each time it runs, so that one preset that cannot be parsed stops it                       |

### Presets in your own code

`presetsOf(cmd)` gives the presets that a command can use. This parses a line that is typed in a prompt, with the presets that it names:

```ts
const presets = ctx.cmd.plugins.config.presetsOf(ctx.cmd)
const typed = parseOptions(splitWords(text), getCommandOptions(ctx.cmd), { wholeFlags: true })
const { options, args } = presets.expand(typed)
```

- `lines` has the line of each preset, by its name.
- `expand(input)` adds what the presets hold to the options and arguments that were typed.
- `parse(what, line)` parses one line, and leaves the names of presets in it. `what` starts the message of an error.
- `assertValid()` throws for the first preset that cannot be parsed.
- `ofLines(lines)` does the same with lines that you pass. Each of the others reads the file again, so use `ofLines(presets.lines)` to read it once for several calls.

## The config command

The plugin adds the command `config` to the app:

- `config edit` opens the file in a text editor, and creates the file first when there is none.
- `config path` prints the path of the file.
- `config check` lists every mistake, and the commands that each mistake stops. With a mistake, the exit code is 1.
- `config history` prints where the copies of earlier configs are, and the newest of them. A copy is saved each time the config changes.
- `config restore <file>` replaces the config with a file, which is a path or the name of a copy.
- `config reset` replaces the config with the defaults.
- `config defaults` prints the default that each option has now. It is there only with `defaults: true`.

`restore` and `reset` ask first, or go on without asking with `-y, --yes`. They save a copy of the config that they replace.

To add a command of your own to `config`, use the object that the plugin offers:

```ts
cli.plugins.config.command.addCommand('where', (cmd) => cmd.setAction(() => console.log(dirpath)))
```

## Mistakes in the config

A mistake stops only the commands that it concerns. Their error names each mistake, and ends with the command that lists all of them:

```
Invalid config.
  defaults/app search/ext: Expected array, got 5
Every mistake: app config check
```

Every other command runs, with its own defaults from the config. The help, the version and the command `config` always run.

| The mistake is in                                                                    | It stops                                                                            |
| ------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------- |
| the defaults of a command                                                            | that command, and each command below it that declares a configurable option itself  |
| the presets of a command                                                             | the same commands, and the command `presets`                                        |
| the section of a command that does not exist, or the whole file, when it is not JSON | every command that declares a configurable option itself, and the command `presets` |

- A command that only inherits its options still runs when a section above it has a mistake. It then uses the defaults of the app for what that section sets.
- The plugin does not check this before the action of an option that you declare. When the option needs the config, throw what `ctx.cmd.plugins.config.errorFor(ctx.cmd)` returns.
- While the config has a mistake in its presets, or one that belongs to no command, no preset is saved or removed.

**A preset that cannot be parsed** is no mistake of the whole section: it is an error only where the preset is used. `config check` lists it, and it also lists a default of `--presets` that names a preset which does not exist:

```
defaults/app search/ext: Expected array, got 5 (stops app search)
presets/app search/old: The preset old cannot be parsed: Unknown option --gone (stops only a command line that names it)
```

A preset with an option that only some of the commands have is listed only when it stops one of them without being typed.

## More settings

Only `filepath` and `history.dirpath` are required. These settings may be left out:

- **`history.max`** is how many copies are saved at most, which is 100 when it is left out.
- **`check(config, { cli })`** lists the mistakes that the types and the choices of the options do not show. Return a list of `{ place, message }`, such as `{ place: ['defaults', 'app search', 'depth'], message: 'No number below zero.' }`. It gets the config without the sections that have a mistake already.
- **`store(store)`** changes how the file is read and written. It gets the `ConfigStore` of [`@bemoje/config`](../config/README.md) that the plugin uses, and returns the one to use in its place.
- **`isHelpOnly({ cmd, argv, opts })`** says whether a run only prints help, although its command has an action. Such a run writes nothing to the file. Before the action of any other command but `config check`, the plugin saves what loading changed.
- **`upgrade(content, { cli })`** turns the config of an earlier version of the app into a config of this version.

### Upgrade an old config

`upgrade` gets the content of the file each time it is loaded. Return a content that needs no change as it is. This one moves the old setting `depth` to the option `--depth` of `app search`:

```ts
config({
  filepath,
  history: { dirpath },
  defaults: true,
  upgrade: (content, { cli }) => {
    const { depth, ...rest } = content as Record<string, unknown>
    return depth === undefined ? content : cli.plugins.config.withDefaultsOf(rest, cli.commands.search, { depth })
  },
})
```

- `withDefaultsOf(content, cmd, values)` moves values to the defaults of a command. A default that the config already has wins. A value that equals the default of an option that the command declares is left out.
- `withPresetsOf(content, cmd)` moves presets to a command, for an app that had one list of presets before its config had them by command.
- The upgraded config is saved when a command runs, and never for the help, the version or `config check`. With a mistake in it, nothing is saved.
- To say that a content cannot be upgraded, throw an error whose `cause` is a `SyntaxError`. It stops the same commands as a file that is not JSON.
