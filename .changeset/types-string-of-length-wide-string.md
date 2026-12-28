---
'@bemoje/types': patch
---

`TStringOfLength`, `TChar` and `TDigit` no longer give `never` for a `string` that is no literal: `TStringOfLength` and `TChar` leave it a `string`, `TDigit` gives any digit. Of a union, `TStringOfLength` and `TChar` give the members of the length. So `isChar` and `isDigit` of `@bemoje/is` narrow a plain `string` to something usable, and `isDigit` takes one.
