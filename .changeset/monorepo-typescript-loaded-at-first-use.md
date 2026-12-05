---
'@bemoje/monorepo': patch
---

`getFileImports` loads the typescript package at its first call, not when the library is imported: a program that imports a function of the library and never parses a file starts about 0.4 s sooner.
