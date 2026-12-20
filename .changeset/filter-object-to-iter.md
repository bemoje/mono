---
'@bemoje/object': major
'@bemoje/cli': patch
---

`filterObject`, `mapObjectKeys` and `sortKeys` are gone from `@bemoje/object`: use `filter`, `mapKeys` and `sortKeys` of `@bemoje/iter`, which take an object. `filter` with a boolean predicate gives a `Partial` of the object. The cli uses `filter`.
