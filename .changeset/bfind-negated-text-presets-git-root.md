---
'@bemoje/bfind': major
---

- A `-t` term that starts with `!` now leaves out the files it matches; write `\!` to search for a `!`.
- Presets, the prompt and the history read quotes: a word that starts with `'` or `"` runs to the next same quote before whitespace, without the quotes. A preset that cannot be read now fails when the config loads.
- A word of the command line with whitespace stays one word.
- New: `bfind presets`, `bfind presets set` and `remove`, and the action `savePreset`.
- New config option `relativeAtGitRoot`: `--relative` by itself at the root of a git repository.
- A `config.json` that is no JSON is reported with its line and column.
