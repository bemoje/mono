---
'@bemoje/composition': patch
'@bemoje/tscode': patch
---

Two libs load less of `es-toolkit`.

- `@bemoje/composition`: `Inspector` imports the single functions it uses, not the index and the `compat` build, and tells an object by `isObjectType` of `@bemoje/is`, which is a new dependency.
- `@bemoje/tscode`: `tsSortImports` sorts by itself, and the lib no longer depends on `es-toolkit`. The order is what it was: by the characters as they are, upper case before lower case, the same on every machine.
