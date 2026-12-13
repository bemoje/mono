---
'@bemoje/cli': patch
'@bemoje/decorators': patch
'@bemoje/eslint': patch
'@bemoje/object': patch
'@bemoje/profiler': patch
'@bemoje/table': patch
'@bemoje/tags': patch
---

An internal file exports one name, the name of the file: a type or helper that another file uses has a file of its own, and one that only its file uses is no longer exported. No API changed: the index and the `exports` are as they were.
