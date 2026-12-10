---
'@bemoje/bfind': patch
---

`bfind index` no longer prints the ten most common extensions. With `-c, --counts` it prints the count of every extension it indexed (`fileExtensions`, with the files without one under an empty name) and of every file type (`fileTypes`): the files whose name matches a glob of the type, 0 for a type without files. With `-J, --json` it prints what it did as JSON, and how far it is to stderr.
