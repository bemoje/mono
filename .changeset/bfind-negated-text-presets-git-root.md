---
'@bemoje/bfind': major
---

- A `-t` term that starts with `!` now leaves out the files it matches; write `\!` to search for a `!`.
- Presets, the prompt and the history read quotes: a word that starts with `'` or `"` runs to the next same quote before whitespace, without the quotes. A preset that cannot be read, or that has a control character, now fails when the config loads.
- A word of the command line with whitespace stays one word.
- What is typed wins over what a preset says: in the prompt, `+docs --no-relative` was relative when the preset had `-R`.
- New: `bfind presets`, `bfind presets set` and `remove`, and the action `savePreset`.
- New config option `relativeAtGitRoot`: `--relative` by itself at the root of a git repository.
- `--text=foo` is read as `--text foo`, on the command line, in the prompt and in a preset, and so are `-tfoo` and flags given together (`-RI`) on the command line. They were read as globs, which found nothing.
- A search with a line break in it is left out of the history, which it split in two.
- A `config.json` that is no JSON is reported with its line and column.
