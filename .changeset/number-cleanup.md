---
'@bemoje/number': minor
---

New `countDecimals(number)`: the number of decimals of the shortest text that gives the number, also one written with an exponent: `1.5e-7` has 8. It takes the place of `countFloatDecimals` of `@bemoje/string`.

The TSDoc of `roundUp`, `roundDown`, `roundWith` and `roundToNearest` says what they do: nothing throws.

`roundWith`, `roundUp` and `roundDown` give a finite number for every finite number. One that is too large to have decimals at the precision, or whose rounded value would be too large, comes back as it is: `roundWith(1e308, 2)` gave `NaN`, and `roundUp(1.5e308, -308)` gave `Infinity`.
