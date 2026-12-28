---
'@bemoje/number': minor
---

New `countDecimals(number)`: the number of decimals of the shortest text that gives the number, also one written with an exponent: `1.5e-7` has 8. It takes the place of `countFloatDecimals` of `@bemoje/string`.

The TSDoc of `roundUp`, `roundDown`, `roundWith` and `roundToNearest` says what they do: nothing throws.
