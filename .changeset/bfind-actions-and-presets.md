---
'@bemoje/bfind': major
---

A search prints the paths it finds: the prompt starts only with `-i, --interactive`, and `bfind` alone prints the help. To always have the prompt, set `"defaults": { "bfind search": { "interactive": true } }` by `bfind config edit`.

- A word without an option before it is a literal, a text that the path has: `bfind foo bar`. Nothing in it is a wildcard: a glob is written after `-g`.
- `-f, --filepath` is `-g, --glob`, read as in a `.gitignore` below the directory searched: a name (`*.test.ts`), with a `/` a path (`src/**`), with a trailing `/` a directory (`docs/`). One without wildcards is that name or path exactly. `-b, --basename` is gone: a glob with no `/` says the name. `-r, --regex` is new: regexes of the path below the directory searched. `-t, --text` is `-t, --content-regex`. `--case-insensitive` holds for the literals, the globs and the regexes of the path. Typed, each option that is gone says what to write.
- A preset of the search and the `defaultPreset` of before are moved to find what they found. On Linux and macOS an absolute word now finds only at the start of a path, and a `--filepath` with no wildcard and a bracket in `defaultPreset` is an error that says what to write.
- `--open [launch]`, `--pipe` and `--clip [paths|command]` say what is done with the files, with and without the prompt. They replace `-a, --action` and `defaultActions` of the config: a default of `--clip` of `command` has a search copy its command.
- `-a` is `--absolute` now, and `-A` is gone.
- A preset that bfind saves, and the command of `--clip command`, name each option by its long flag, also where the short one is typed.
- Presets are named by `-p <names...>`, not `+name`, and may name each other.
- `--no-<long>` turns off a flag, `--open`, `--clip` or `--cwd`, also what a preset or a default turns on, and the help says so of each: `(negate: --no-<long>)`. `-I` and `-N` are gone. Any other option that takes a value cannot be negated.

- Presets are kept by command, and every command with options of its own and no subcommands takes them, but not `bfind config`: `bfind index --save-preset nightly` and `bfind index -p nightly`. `bfind presets` lists them by command, and `presets set` and `presets remove` are of the search unless `-c, --command <name>` says another. A search builds an index of `bfind index -p nightly` anew with what that preset held. A config with one list of presets is moved as it loads: they are those of the search.

A preset with a word that is gone, such as an action after `-a`, fails and says what to write: edit it by `bfind config edit`. A line of the history of the prompt with such a word is left out.
