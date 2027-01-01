---
'@bemoje/cli': major
---

`negate` no longer gives a flag an uppercase short flag that turns it off: `-I` of `-i, --interactive` is gone, and so is `negatingShortOf`. Use `--no-<long>`; the letter is free for another option.

New:

- `negate` on an option that takes a value: `--no-<long>` undoes what was given before it. `--no-cwd` takes no value; `--no-ext ts md` takes those values out of a list, `--no-ext` all of them.
- `takesBareWords` on a list option: a word that is no option is a value of it.
- `readOptions`, `optionValuesOf`, `writeOptionWords` and the type `GivenOption`: read words as a command does, and write them again, with `longNames` each option by its long flag.
- `Command.setOptionExpansion`: put options in the place of others, as a preset.

Fixed: a subcommand, and the first argument with `setFirstArgumentEndsOptions`, is no longer found among the values of a list (`--ext=a sub`), and is found after a list that an option ended (`--ext a -v sub`). `--no-<flag>=value` is the error `Option --no-<flag> does not take a value`, not an unknown option.
