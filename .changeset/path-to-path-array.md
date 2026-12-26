---
'@bemoje/path': minor
---

New `toPathArray` turns a path, a string or segments, into its segments, the same on every platform: `/usr//lib/../bin/` is `['', 'usr', 'bin']`, the current folder is `[]`, the root is `['']`, and a path to a server starts with two empty segments.
