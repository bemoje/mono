---
'@bemoje/fs': patch
---

`resolveDirpathGlobs` and `deleteOlderThan` no longer fail on a link that leads nowhere. `resolveDirpathGlobs` also leaves out a link to a file and a directory that there is no right to resolve, as `C:/*` matches on Windows.
