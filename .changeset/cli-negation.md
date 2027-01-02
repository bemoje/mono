---
'@bemoje/cli': major
---

`negate` is gone: `--no-<long>` turns any flag off, and the help writes it as `--<long>` and says `(negate: --no-<long>)` after its description, but not for `--help`, `--version` and a flag with an `action`. A flag no longer gets an uppercase short flag that turns it off (`-I` of `-i, --interactive`), and `negatingShortOf` is gone: the letter is free for another option. `--no-<long>` also turns off an option written `[value]` with an `implicitValue`, and is an error for any other option that takes a value.

New:

- `readOptions`, `optionValuesOf`, `writeOptionWords` and the type `ParsedOption`: read words as a command does, into `{ options, args, errors }`, and write them again, with `longNames` each option by its long flag.
- `ParsedInput`: the options and the arguments of a command line, as `{ options, args }`. `writeOptionWords` takes one.
- `transformInput` of the plugin builder that `use` hands a plugin: takes an `InputTransform`, which gets the `ParsedInput` that the user typed and returns the one to use in its place, as a preset does.

Fixed: a subcommand, and the first argument with `setFirstArgumentEndsOptions`, is no longer found among the values of a list (`--ext=a sub`), and is found after a list that an option ended (`--ext a -v sub`). `--no-<flag>=value` is the error `Option --no-<flag> does not take a value`, not an unknown option.
