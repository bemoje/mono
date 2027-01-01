---
'@bemoje/cli-config': minor
---

The config and the presets follow an option that a command overrides (`overrideOption` of `@bemoje/cli`): where it is hidden from the config the part of the command may not hold it and it has no value of the config, a preset that is named and holds it is an error, and no preset is saved with it. An overridden default is the app's default there, and a list that adds to its default is also written there, or where it is next shown to the config, with that default, unless a part above sets it. `hideFromConfig: false` lets the parts from there down hold an option that the declaring command hides. `expand` of the presets takes the command that takes the command line, whose default of `--presets` then holds.
