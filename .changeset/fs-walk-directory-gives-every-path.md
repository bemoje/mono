---
'@bemoje/fs': minor
---

`walkDirectory` gives every path: some were left out, among them hard links and, on Windows, files that share their name with another. `ignoreInodes` has no effect any more. With `followSymlinks`, a circle of links ends and a link's target is given by its real path. It throws the error of the file system for a directory that cannot be read itself, and also for a failure below it that is not of a missing or unreadable path. No longer depends on `walkdir`. New `isWithinItself`: whether a directory is one of those it is in, as where a volume is mounted inside itself.
