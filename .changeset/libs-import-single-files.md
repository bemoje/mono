---
'@bemoje/cli': patch
'@bemoje/decorators': patch
'@bemoje/fn': patch
'@bemoje/map': patch
'@bemoje/node': patch
'@bemoje/object': patch
---

Imports single functions and types from the packages it depends on (`es-toolkit/predicate/isFunction`, `@bemoje/types/Any`) instead of the whole package. Nothing changes in how it is used.
