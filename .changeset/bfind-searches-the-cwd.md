---
'@bemoje/bfind': major
---

What to change:

- A search covers the current working directory, not all that is indexed: `-c <dir>` names another, as your home directory.
- Paths below the current working directory are relative to it, any other one absolute. `-A, --absolute` shows every one absolute.
- `-R, --relative` is gone, as that is the default: remove it from your presets and scripts. The search history drops it by itself.
- `-i` searches in the prompt and `-I` prints the paths, as before. `-n` puts `:line:column` after each path and `-N` takes it back.
- What every search starts from is `defaultPreset` of the config, a line as a preset has it: `bfind presets default <words...>` sets it.
