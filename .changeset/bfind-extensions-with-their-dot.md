---
'@bemoje/bfind': major
---

A long flag is read only as it is written: `--lineNumbers` is an unknown option, also in a preset, and the error says `Did you mean --line-numbers?`.

`--ext` keeps each extension with its dot, also after `!`: `-e ts '!json'` is `--ext .ts !.json` in the `?` help, a saved preset and the history of your shell, and `--no-ext .ts` undoes `-e ts`.
