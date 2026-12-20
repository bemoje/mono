---
'@bemoje/object': major
'@bemoje/cli': patch
---

`filterObject` and `mapObjectKeys` moved to `@bemoje/iter`: import them from `@bemoje/iter/filterObject` and `@bemoje/iter/mapObjectKeys`. `filterObject` with a boolean predicate now gives a `Partial` of the object. The cli takes `filterObject` from there.
