---
'@bemoje/monorepo': major
---

`createLibIndexFiles` returns a problem for a default export in a file directly in `src/` or `src/types/`, also when it is of the name of the file and beside the named export. A file of a lib exports by name and has no default export.
