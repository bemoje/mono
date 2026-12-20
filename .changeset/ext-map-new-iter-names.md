---
'@bemoje/map': major
---

`sort` is now `mapSort`: `sort` is a function of `@bemoje/iter`, and a name is one lib's only. `ExtMap` takes its `filter`, `map`, `mapKeys`, `mapValues` and `reduce` from the new functions of `@bemoje/iter` (`filter`, `map`, `map.iterable`, `mapKeys`, `reduce`), and does the same. Its `toObject` keeps an own `__proto__` key as an own key.
