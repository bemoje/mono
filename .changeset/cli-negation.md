---
'@bemoje/cli': major
---

`negate` is gone: `--no-<long>` turns any flag off, and the help writes it as `--<long>` and says `(negate: --no-<long>)` after its description, but not for `--help`, `--version` and a flag with an `action`. A flag no longer gets an uppercase short flag that turns it off (`-I` of `-i, --interactive`), and `negatingShortOf` is gone: the letter is free for another option. `--no-<long>` also turns off an option written `[value]` with an `implicitValue`, and is an error for any other option that takes a value.

New:

- `readOptions`, `optionValuesOf`, `writeOptionWords` and the type `GivenOption`: read words as a command does, and write them again, with `longNames` each option by its long flag.
- `transformInput` of the plugin builder that `use` hands a plugin: change the options given, as a preset does.
- `givenArgumentsOf`: the words a command takes as arguments, as an entry among the options given, so that they can be handed on with them: `writeOptionWords` writes them as words of their own, and an input transform that gives such an entry adds to the arguments.

Fixed: a subcommand, and the first argument with `setFirstArgumentEndsOptions`, is no longer found among the values of a list (`--ext=a sub`), and is found after a list that an option ended (`--ext a -v sub`). `--no-<flag>=value` is the error `Option --no-<flag> does not take a value`, not an unknown option.
