---
'@bemoje/cli': major
---

A long flag has to be typed as it is declared. For the option `--line-numbers`, `--lineNumbers` and `--no-lineNumbers` are unknown options, and the error names the right flag: `Unknown option --lineNumbers. Did you mean --line-numbers?`. This also holds for a saved command line, and with `wholeFlags`. The names of the parsed options stay in camel case: `opts.lineNumbers`.

New: `normalizeValue` of an option with a value changes each typed value to the form that the program uses. It also runs on the values of a value source, but not on a default or an implicit value. It runs before the `choices` are checked. What it throws is an error of the command line.
