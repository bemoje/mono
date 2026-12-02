---
'@bemoje/path': major
---

The lib no longer depends on `upath`, which loads node's `path` module: it uses `pathe`, which imports nothing of node, and a few helpers of its own where the two differ. On Windows its functions return what they returned.

On Linux, on macOS and in a browser, a path with a drive letter, backslashes or a UNC root is now read as the Windows path it is, where it was read as a name: `root('C:/x')` is `'C:/'` (it was `''`), and `isRelative('C:/x')` is `false` (it was `true`).

`toCwdRelative` of a path relative to a drive (`C:a`) no longer reads the working directory that Windows keeps for each drive: it takes the working directory when it is on that drive, and the root of the drive otherwise.
