---
'@bemoje/bfind': minor
---

The config's `defaultActions` sets what enter in the search prompt does with the files, of `copyPaths`, `copyCommand`, `print`, `openInEditor` and `openWithDefaultApp`. With `ask`, as `["ask"]` by default, it asks what to do, as ctrl+o does, with the others chosen already. Enter no longer prints and copies the paths unless `defaultActions` says so.
