---
'@bemoje/bfind': patch
'@bemoje/fs': patch
'@bemoje/open-repo': patch
---

`bfind` and `open-repo` no longer load `fs-extra`, and `resolveDirpathGlobs` does not either: `node:fs` is used, so a search, a build of the index and opening a repo load less.
