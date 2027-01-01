---
'@bemoje/fs': minor
---

`walkDirectory` gives every path: some were left out, among them hard links and, on Windows, files that share their name with another. `ignoreInodes` has no effect any more. With `followSymlinks`, a circle of links ends, and what a link leads to outside the directory walked is given by its real path. It does not go into a directory that it is in already, as a volume mounted inside itself, and a very deep tree no longer overflows the stack. A directory that cannot be read itself throws the error of the file system. No longer depends on `walkdir`. New `createLoopDetector`: tells a walk of your own of a directory that it is in already.
