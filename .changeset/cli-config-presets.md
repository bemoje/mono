---
'@bemoje/cli-config': minor
---

New: presets, which are options and arguments that the user saves under a name in the config file. Turn them on with `config({ filepath, history, presets: true })`.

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
