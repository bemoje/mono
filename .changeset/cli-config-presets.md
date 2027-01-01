---
'@bemoje/cli-config': minor
---

Presets: options of a command with their values, saved by name in the config file of the app, and a default preset that every run starts from. `presetSettings` goes into the schema of the config, `Presets` reads and checks them, `addPresetOptions` adds `-p, --presets <names...>` and `-s, --save-preset <name>` to a command, and `presetsCommand` makes the command that lists, sets and removes them. A saved line names each option by its long flag. `splitWords`, `writtenWordsOf` and `joinWords` cut a line into words and write it again.
