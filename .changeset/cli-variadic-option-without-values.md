---
'@bemoje/cli': patch
---

An optional variadic option (`[values...]`) given without values no longer takes the option after it, or `--`, as its value: `-t -R` is `-t` without values and the flag `-R`.
