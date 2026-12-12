---
'@bemoje/bfind': minor
---

`bfind files [presets...]` types the options of presets of the config before what is given, as `-l` types what was searched last: with `"presets": { "docs": "-f docs -e md" }`, `bfind f +docs -t foo` opens the prompt with `-f docs -e md -t foo` typed. A preset is typed as `+docs` in the prompt too. A preset has options and their values only, as they are typed in the prompt. A word that is no preset, and a word of a preset that is no option nor the value of one, are errors. The command that the prompt copies gives the globs of the path by `-f`, and the presets as `+docs`.
