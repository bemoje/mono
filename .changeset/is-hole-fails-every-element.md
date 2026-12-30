---
'@bemoje/is': patch
---

`isStringArray`, `isNamedFunctionArray`, `isPosIntArray` and a validator of `IsArrayWhereEach` read a hole of an array as the `undefined` it gives, where they skipped it: `new Array(3)` is no string array.
