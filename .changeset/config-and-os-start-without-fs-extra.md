---
'@bemoje/cli-config': patch
'@bemoje/config': patch
'@bemoje/os': patch
---

No longer depends on `fs-extra`: `node:fs` is used, so loading the package loads less.
