# @bemoje/cli-config

## 1.0.0

### Major Changes

- a80e2d8: An app gets its config from a plugin: `config({ filepath, history })`. Use it on the root, before you add a command. The config file has only `defaults` and `presets`, so a setting of the app is an option of a command. The file is created when something is saved to it.

  New:

  - With `defaults: true`, the config sets the default of any configurable option of any command, such as `{ "app search": { "ext": ["ts"] } }`. Each value is checked as if the user typed it. The help shows `from config`. The defaults come from a value source of `@bemoje/cli` with the name `config`.
  - The section of a command can also set the options that the command inherits. The section nearest to the command wins, up to the section of the command that declares the option.
  - A list that adds to its default is whole in the config. A list that is not set is written with the default of the app when a command runs, on `config reset`, and before `config edit` opens the file.
  - `config defaults` prints the default that each option has now, without the environment variables.
  - `config check` lists every mistake of the config with the commands that it stops. It writes nothing, and exits with 1 when there is a mistake.
  - `cmd.plugins.config` offers the command `config`, the config file, and `errorFor(cmd)`, which tells why a command cannot run.
  - The settings `store`, `upgrade` and `check` change how the file is read and written, turn the config of an earlier version into one of this version, and list more mistakes, each a `{ place, message }`. For `upgrade`, `cmd.plugins.config.withDefaultsOf` moves values to the defaults of a command.
  - `defaultsKeyOf(cmd)` gives the key that a command has in the config.

  A mistake in the config stops only the commands that it concerns, with an error that names it and ends with the command that lists every mistake. A mistake in the section of a command stops that command, and the commands below it that declare a configurable option. Any other mistake stops every command that declares a configurable option. The help, the version and the command `config` always run.

  What loading changes, such as a config that is upgraded, is written when a command runs, and never for the help or the version. `isHelpOnly` says which other runs only print help.

  The errors, the help and the schema of the config are worded anew, and saving a preset that a mistake in the presets of another command stops ends with `Every mistake: <app> config check`.

- 03bb6c6: `configCommand` is gone. The plugin `config({ filepath, history })` adds the command `config`, and gets the paths of the config file and of the copies.

  `config restore <file>` takes the path of a file, or the name of a copy in the history.

### Minor Changes

- 1655a5a: The config and the presets follow an option that a command overrides with `overrideOption` of `@bemoje/cli`:

  - With `hideFromConfig: true`, the section of the command cannot set the option, and the command gets no value for it from the config. A preset that is typed and holds the option is an error, and no preset is saved with it.
  - With `hideFromConfig: false`, the sections from that command down can set an option that the declaring command hides.
  - A `defaultValue` is the default of the app on that command. A list that adds to its default is written with that default under the command, or under the first command below it that can set it, unless a section above sets the list.

- a55457d: New: presets, which are options and arguments that the user saves under a name in the config file. Turn them on with `config({ filepath, history, presets: true })`.

  - Each command that declares a configurable option takes presets, but not the command `config`. Each of these commands that has no subcommands gets `-p, --presets <names...>`, which uses presets, and `-s, --save-preset <name>`, which saves the command line as a preset.
  - Presets are saved by command, under the same keys as `defaults`. A command can also use the presets of the commands above it. When two have the same name, the preset nearest to the command is used.
  - The options of a preset count as if they were typed where the preset is named, and its arguments come after the typed arguments. A saved line names each option by its long flag, and has the arguments first.
  - The command `presets` lists the presets by command. `presets set` and `presets remove` take `-c, --command <name>`, such as `-c "db migrate"`, or the name of the root.
  - The default of `--presets` is set in the section of a command that has the option. With the plugin `env`, its variable is such as `APP_SEARCH_PRESETS`.
  - `config check` lists each preset that cannot be parsed or has a value that the app does not allow, and each default of `--presets` that names a preset which does not exist, with what it stops. A mistake in the presets of a command stops that command, and the commands below it that take presets.
  - `presets: { hintFor, assertSavable, assertValues, parsesEveryPreset }` adds hints and checks of the app. Each function gets the command, and `assertSavable` and `assertValues` also get the options and arguments of the preset.
  - `cmd.plugins.config.presetsOf(cmd)` gives the presets of a command to your own code. `expand` adds what the presets hold to the typed options and arguments, `parse` parses one line, and `assertValid` checks every preset. They use the config file, or the lines that you pass to `ofLines(lines)`.
  - `withPresetsOf(content, cmd)` moves a config with one list of presets to a command, for an `upgrade`.
  - `splitWords` and `writtenWordsOf` cut a line into words, and `joinWords` writes one.

### Patch Changes

- d36814f: `config edit` throws an error that is not about the config, which is a bug. It no longer logs such an error and opens the editor.
- 1c0b0e9: No longer depends on `fs-extra`: `node:fs` is used, so loading the package loads less.
- Updated dependencies [81c098c]
- Updated dependencies [29bf147]
- Updated dependencies [5ba4edf]
- Updated dependencies [5d55b0a]
- Updated dependencies [57d3978]
- Updated dependencies [7091adf]
- Updated dependencies [d0575ac]
- Updated dependencies [daca452]
- Updated dependencies [1655a5a]
- Updated dependencies [58b3ec9]
- Updated dependencies [85ef56e]
- Updated dependencies [07b3193]
- Updated dependencies [c4f5369]
- Updated dependencies [1c0b0e9]
- Updated dependencies [03bb6c6]
- Updated dependencies [b188490]
- Updated dependencies [d12cbf1]
  - @bemoje/cli@12.0.0
  - @bemoje/config@7.0.0
  - @bemoje/os@4.0.1
  - @bemoje/run@0.3.1

## 0.0.6

### Patch Changes

- 5b6cded: The TSDoc names no other code and holds no `@param`: what is said about a parameter is on the parameter. No behaviour changes.
- ee0f802: The examples in the TSDoc are written from files that are run before each release, so they work as shown. One whose use is obvious is gone. No behaviour changes.
- 4324073: Each subpath of the package is a file of its own, where every one was the whole package in one file. A bundler that is given one function now takes that function and what it uses: from `@bemoje/iter`, esbuild takes 0.9 KB for `toObject`, minified, where it took the whole package, 11 KB. In node, an import of a subpath loads only the files it needs.

  - An import of the package itself (`@bemoje/iter`) loads every one of those files, so in node it takes longer than it did, about 0.4 ms a file on Windows: 30 ms in place of 3 ms for `@bemoje/iter`, 27 in place of 14 for `@bemoje/is`. An import of a subpath takes 3 to 5 ms for either. Where start time counts, import the subpaths.
  - Code and state that functions share still load once, whichever way they are imported.
  - A subpath exports only its own name: `import { filter } from '@bemoje/iter/map'`, which worked, now fails. Import each name from its own subpath, or from the package.
  - The README lists the types of the package too.

- cee97c6: The README is corrected where it did not match the package.
- e0b8fea: An error that comes from a bug is thrown, where it was taken for "nothing there" and passed over in silence: in `findPackageManagerOfDirectory` of run, `isLinuxProgramInstalled` of os, `config history` of cli-config, and the reading of the config, the index lock and the files searched of bfind. A file that is missing, locked or not valid is handled as before.
- Updated dependencies [4324073]
- Updated dependencies [44a83bb]
- Updated dependencies [2769685]
- Updated dependencies [2769685]
- Updated dependencies [fbd4493]
- Updated dependencies [2124b90]
- Updated dependencies [a98bc0c]
- Updated dependencies [5b6cded]
- Updated dependencies [c7d23a9]
- Updated dependencies [ee0f802]
- Updated dependencies [f82b6ea]
- Updated dependencies [247df60]
- Updated dependencies [a98bc0c]
- Updated dependencies [856dad0]
- Updated dependencies [ee0f802]
- Updated dependencies [4324073]
- Updated dependencies [cb17ee3]
- Updated dependencies [6f96d2d]
- Updated dependencies [cee97c6]
- Updated dependencies [e0b8fea]
- Updated dependencies [7e826e8]
- Updated dependencies [3ee82cb]
- Updated dependencies [c7d23a9]
- Updated dependencies [edf1e58]
- Updated dependencies [0bf7a98]
- Updated dependencies [e0b8fea]
  - @bemoje/cli@11.0.0
  - @bemoje/config@6.0.0
  - @bemoje/fn@4.0.0
  - @bemoje/os@4.0.0
  - @bemoje/run@0.3.0

## 0.0.5

### Patch Changes

- Updated dependencies [93d14e4]
- Updated dependencies [138f664]
- Updated dependencies [2e0a5db]
  - @bemoje/cli@10.0.0

## 0.0.4

### Patch Changes

- 46039c1: The README marks the exports list as generated and overwritten.
- Updated dependencies [0857881]
- Updated dependencies [c74c721]
- Updated dependencies [46039c1]
  - @bemoje/cli@9.0.1
  - @bemoje/run@0.2.2
  - @bemoje/config@5.0.2
  - @bemoje/os@3.0.4

## 0.0.3

### Patch Changes

- ba0166c: The subcommands of `configCommand` are added by their aliases and names (`'e | edit'`): the commands and their aliases are as before.
- e02daab: The source is formatted anew, by the new ESLint config: arrow functions have a body in braces. Nothing changes in what the package does.
- Updated dependencies [8b5fa8f]
- Updated dependencies [1d43119]
- Updated dependencies [8b5fa8f]
- Updated dependencies [8e59a77]
- Updated dependencies [8e59a77]
- Updated dependencies [8b5fa8f]
- Updated dependencies [39d0f81]
- Updated dependencies [8b5fa8f]
- Updated dependencies [ba0166c]
- Updated dependencies [85bd235]
- Updated dependencies [e02daab]
  - @bemoje/cli@9.0.0
  - @bemoje/config@5.0.1
  - @bemoje/run@0.2.1

## 0.0.2

### Patch Changes

- Updated dependencies [70df8e0]
- Updated dependencies [5c794d6]
- Updated dependencies [5fff61f]
- Updated dependencies [3d311d7]
- Updated dependencies [749630f]
- Updated dependencies [39a003c]
- Updated dependencies [acd9dcc]
- Updated dependencies [514b6b6]
- Updated dependencies [4b61d60]
  - @bemoje/cli@8.0.0
  - @bemoje/config@5.0.0
  - @bemoje/os@3.0.3
