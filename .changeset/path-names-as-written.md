---
'@bemoje/path': patch
---

`hasParentDirname` and `hasExtname` take the name and the extensions as they are written, not as parts of a regular expression: `foo.bar` no longer matches the folder `fooXbar`, `d.ts` no longer matches `types.dxts`, and `c++` no longer throws.
