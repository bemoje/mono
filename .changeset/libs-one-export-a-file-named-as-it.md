---
'@bemoje/array': patch
'@bemoje/config': patch
'@bemoje/crypto': patch
'@bemoje/date': patch
'@bemoje/decorators': patch
'@bemoje/is': patch
'@bemoje/map': patch
'@bemoje/number': patch
'@bemoje/path': patch
'@bemoje/profiler': patch
'@bemoje/string': patch
'@bemoje/tschema': patch
'@bemoje/fn': minor
'@bemoje/fs': minor
'@bemoje/object': minor
'@bemoje/regex': minor
'@bemoje/table': minor
'@bemoje/template': minor
'@bemoje/terminal': minor
---

Every export of the package is declared in a file of its own, named as the export: a value in `src/<name>.ts`, a type in `src/types/<Name>.ts`. The index exports each one by name, and what the package exports is the same as before.

For the packages with a minor bump (`fn`, `fs`, `object`, `regex`, `table`, `template`, `terminal`), the types that were declared beside a function are now importable by a subpath of their own, as every export is: `import type { FunctionSpyOptions } from '@bemoje/fn/FunctionSpyOptions'`.
