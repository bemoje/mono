---
'@bemoje/fs': minor
---

`resolveDirpathGlobs` takes an optional second argument, `onUnresolvable(dirpath, error)`, which is told of each directory it leaves out for an error. It now also leaves out a match that is in use or on a share that cannot be reached, instead of throwing.
