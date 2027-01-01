---
'@bemoje/cli-config': minor
---

Presets: options of a command with their values, saved by name in the config file of the app. `use(presets())` adds `-p, --presets <names...>` and `-s, --save-preset <name>` to one command of an app with a config, and the `presets` command lists, sets and removes them. A saved line names each option by its long flag. `presetsOf(cmd)` gives them to the app, to `expand` what is given, `read` a line and check that all are valid with `assertValid`, and `splitWords`, `writtenWordsOf` and `joinWords` cut a line into words and write it again.
