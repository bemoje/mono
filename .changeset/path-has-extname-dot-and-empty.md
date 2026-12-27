---
'@bemoje/path': patch
---

`hasExtname` takes an extension with or without its leading dot: `.ts` now matches `a.ts`. An empty extension and an empty array no longer match a path that ends in a dot.
