---
'@bemoje/bfind': major
---

The config sets the default of any option of any command, as `"defaults": { "bfind search": { "lineNumbers": true } }`; `bfind config defaults` prints those that hold. It replaces `defaultPreset` and `presets default`.

- The settings of what is indexed are options of `bfind index` now, as `--rootdirs` and `--ignore-dirnames-glob`. The ignore options add to their default, and `!pattern` in one says that what it matches is not ignored after all.
- A search that builds the index anew uses the options that the index was built with.
- A config of before is moved as it loads, and kept in the history. Its words of `defaultPreset` are defaults of `bfind search`.
- A value that is given replaces a default, where the default preset added to it: with `--ext md` moved, a typed `--ext ts` finds only `.ts`.
- A preset that is named replaces those that the default of `--presets` names.
- A pattern that starts with `!` in an ignore list of an old config changes meaning: it says what is not ignored after all.
- A root directory in the config has to be absolute: one that is not is an error that names it.
- `--clip` alone copies the paths.
- `bfind shell` works also with a config that is not valid.
