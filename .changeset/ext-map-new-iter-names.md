---
'@bemoje/map': patch
---

`ExtMap` takes its `filter`, `map`, `mapKeys`, `mapValues` and `reduce` from the new names of `@bemoje/iter`, and does the same. Its `toObject` keeps an own `__proto__` key as an own key.
