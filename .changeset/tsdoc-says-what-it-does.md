---
'@bemoje/is': patch
'@bemoje/path': patch
---

The TSDoc of `isObjectType` says that an array is one, and `null` and a function are not. That of `isEven` and `isOdd` no longer says that they throw for a fraction: it is not even, and it is odd. That of `dirnameDeep` says that a relative path gives a relative one. No behaviour changes.
