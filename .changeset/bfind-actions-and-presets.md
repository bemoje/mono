---
'@bemoje/bfind': major
---

A search prints the paths it finds: the prompt starts only with `-i, --interactive`, and `bfind` alone prints the help. To always have the prompt: `bfind presets default --interactive`.

- A word without an option before it is a glob of the path: `bfind foo bar`.
- `--open [launch]`, `--pipe` and `--clip <paths|command>` say what is done with the files, with and without the prompt. They replace `-a, --action` and `defaultActions` of the config: `bfind presets default --clip command` has a search copy its command.
- `-a` is `--absolute` now, and `-A` is gone.
- A preset that bfind saves, and the command of `--clip command`, name each option by its long flag, also where the short one is typed.
- Presets are named by `-p <names...>`, not `+name`, and may name each other.
- `--no-<long>` turns a flag off, also one that a preset turns on, and the help says so of each: `(negate: --no-<long>)`. `-I` and `-N` are gone. An option that takes a value cannot be negated.

A preset with a word that is gone fails and says what to write: edit it by `bfind config edit`. A line of the history of the prompt with such a word is left out.
