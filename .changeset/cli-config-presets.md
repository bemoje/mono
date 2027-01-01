---
'@bemoje/cli-config': minor
---

Presets: options of a command with their values, saved by name in the config file of the app. `use(presets())` adds `-p, --presets <names...>` and `-s, --save-preset <name>` to one command below the config, and the `presets` command, which lists, sets and removes them, to the root. A saved line names each option by its long flag. `config check` lists each preset that cannot be read or holds a value that `assertValues` refuses, and a default of `--presets` that names none, and with `readsEveryPreset` says that an unreadable preset stops the command. `cmd.plugins.presets` gives them to the app, to `expand` what is given, `read` a line and check that all are valid with `assertValid`, by the file or by `ofLines(lines)`, and `splitWords`, `writtenWordsOf` and `joinWords` cut a line into words and write it again.
