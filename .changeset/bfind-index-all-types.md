---
'@bemoje/bfind': patch
---

`bfind index` prints what it did as JSON, with the count of every extension it indexed (`fileExtensions`, with the files without one under an empty name), not the ten most with the rest summed, and of every file type (`fileTypes`): the files whose name matches a glob of the type, 0 for a type without files.
