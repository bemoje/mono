---
'@bemoje/bfind': patch
'@bemoje/monorepo': patch
'@bemoje/node': patch
'@bemoje/number': patch
'@bemoje/os': patch
'linkedin-resume': patch
---

es-toolkit's functions are imported each by its own path, not from the package root, which loads all of it: bfind starts about 35 ms sooner.
