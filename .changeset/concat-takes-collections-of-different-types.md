---
'@bemoje/iter': minor
---

`concat`, `concat.iterables` and `concat.asyncIterables` take arrays, Sets, Maps or iterables of different element types and give the union: `concat(['a'], [1])` is `(string | number)[]`. Same-typed calls give what they gave, and an explicit type argument still works.
