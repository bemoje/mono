---
'@bemoje/path': minor
---

New `toPathArray` turns a path, a string or segments, into segments normalized with upath: `/usr//lib/../bin/` is `['', 'usr', 'bin']`.
