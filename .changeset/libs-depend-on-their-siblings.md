---
'@bemoje/array': minor
'@bemoje/cli': minor
'@bemoje/composition': minor
'@bemoje/config': minor
'@bemoje/decorators': minor
'@bemoje/fn': minor
'@bemoje/is': minor
'@bemoje/iter': minor
'@bemoje/map': minor
'@bemoje/monorepo': minor
'@bemoje/node': minor
'@bemoje/object': minor
'@bemoje/path': minor
'@bemoje/profiler': minor
'@bemoje/prompt': minor
'@bemoje/stacktrace': minor
'@bemoje/table': minor
'@bemoje/template': minor
'@bemoje/tscode': minor
---

The other `@bemoje` packages that this one uses are now its dependencies, installed beside it, where it carried a copy of each of them in its own files. A class or function of one of them is then one and the same wherever several `@bemoje` packages are installed together, and a fix in one of them reaches this package without a new release of it. What the package exports is unchanged.
