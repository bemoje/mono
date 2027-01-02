---
'@bemoje/bfind': major
---

A search prints the paths it finds: the prompt starts only with `-i, --interactive`, and `bfind` alone prints the help. To always have the prompt, set `"defaults": { "bfind search": { "interactive": true } }` by `bfind config edit`.

- A word without an option before it is a glob of the path: `bfind foo bar`.
- `--open [launch]`, `--pipe` and `--clip [paths|command]` say what is done with the files, with and without the prompt. They replace `-a, --action` and `defaultActions` of the config: a default of `--clip` of `command` has a search copy its command.
- `-a` is `--absolute` now, and `-A` is gone.
- A preset that bfind saves, and the command of `--clip command`, name each option by its long flag, also where the short one is typed.
- Presets are named by `-p <names...>`, not `+name`, and may name each other.
- `--no-<long>` turns off a flag, `--open`, `--clip` or `--cwd`, also what a preset or a default turns on, and the help says so of each: `(negate: --no-<long>)`. `-I` and `-N` are gone. Any other option that takes a value cannot be negated.

- Presets are kept by command, and every command with options of its own and no subcommands takes them, but not `bfind config`: `bfind index --save-preset nightly` and `bfind index -p nightly`. `bfind presets` lists them by command, and `presets set` and `presets remove` are of the search unless `-c, --command <name>` says another. A search builds an index of `bfind index -p nightly` anew with what that preset held. A config with one list of presets is moved as it loads: they are those of the search.

A preset with a word that is gone fails and says what to write: edit it by `bfind config edit`. A line of the history of the prompt with such a word is left out.
