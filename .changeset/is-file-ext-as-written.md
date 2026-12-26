---
'@bemoje/is': patch
---

`IsFileExt` takes the extension as it is written, not as part of a regular expression: `d.ts` no longer matches `types.dxts`, and `c++` no longer throws.
