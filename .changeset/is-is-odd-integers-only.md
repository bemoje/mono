---
'@bemoje/is': patch
---

`isOdd` gives `false` for a number that is no integer (`2.5`, `NaN`, `Infinity`), where it gave `true`.
