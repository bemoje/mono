---
'@bemoje/bfind': major
---

The config sets the default of any option of any command, as `"defaults": { "bfind search": { "lineNumbers": true } }`; `bfind config defaults` prints those that hold. It replaces `defaultPreset` and `presets default`.

- The settings of what is indexed are options of `bfind index` now, as `--rootdirs` and `--ignore-dirnames-glob`. The ignore options add to their default, and `!pattern` in one says that what it matches is not ignored after all.
- A search that builds the index anew uses the options that the index was built with.
- A config of before is moved as it loads, and kept in the history. A pattern that starts with `!` in one of its ignore lists changes meaning: it says what is not ignored.
- `--clip` alone copies the paths.
- `bfind shell` works also with a config that is not valid.
