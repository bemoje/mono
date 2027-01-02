---
'@bemoje/cli': major
---

`--no-<long>` turns off every flag, so the setting `negate` is gone. The help shows the flag as `--<long>`, with `(negate: --no-<long>)` after its description, but not for `--help`, `--version` and a flag with an `action`. A flag no longer gets an uppercase short flag that turns it off (`-I` for `-i, --interactive`), so that letter is free for another option, and `negatingShortOf` is gone. `--no-<long>` also turns off an option that is declared as `[value]` with an `implicitValue`. For any other option with a value it is an error.

New:

- `parseOptions`, `optionValuesOf`, `toArgv` and the type `ParsedOption`: parse argv as a command does, into `{ options, args, errors }`, and write it back. With `longNames`, every option is written with its long flag.
- `ParsedInput`: the options and the arguments of a command line, as `{ options, args }`. `toArgv` takes one.
- `transformInput` of the plugin builder that `use` passes to a plugin: it takes an `InputTransform`, which gets the `ParsedInput` that the user typed and returns the one to use. Presets work this way.

Fixed:

- A subcommand, and the first argument with `setFirstArgumentEndsOptions`, is found after a list that another option ended (`--ext a -v sub`), and is no longer found among the values of a list (`--ext=a sub`).
- `--no-<flag>=value` is the error `Option --no-<flag> does not take a value`, and not an unknown option.
