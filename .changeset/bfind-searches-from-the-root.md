---
'@bemoje/bfind': minor
---

`bfind [presets...] [options]` searches, as `bfind search` does (also `s`, and `files` or `f` as before), which is not listed in the help. `-s, --save-preset <name>` saves the search of the command line as a preset, without searching: not `--debug`. `-i, --interactive` takes back the `-I, --no-interactive` of a preset, which a preset can now have: the later one wins.
