---
'@bemoje/cli': major
---

A long option is read only as it is declared. `--lineNumbers` and `--no-lineNumbers` of `--line-numbers` are unknown options, and the error names the one meant: `Unknown option --lineNumbers. Did you mean --line-numbers?`. Also in a stored line, and with `wholeWords`. The keys of the parsed options stay camelCase (`opts.lineNumbers`).

New: `normalizeValue`, of an option that takes a value, makes a value as it is written into the one that is kept. It is applied to every value given in words, also after `--no-<long>`, not to a default, an implicit value or an environment value; `choices` are checked against what it makes. What it throws is an error of the command line.
