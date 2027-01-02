---
'@bemoje/cli-config': minor
---

The config and the presets follow an option that a command overrides with `overrideOption` of `@bemoje/cli`:

- With `hideFromConfig: true`, the section of the command cannot set the option, and the command gets no value for it from the config. A preset that is typed and holds the option is an error, and no preset is saved with it.
- With `hideFromConfig: false`, the sections from that command down can set an option that the declaring command hides.
- A `defaultValue` is the default of the app on that command. A list that adds to its default is written with that default under the command, or under the first command below it that can set it, unless a section above sets the list.
