---
'@bemoje/monorepo': major
'@bemoje/devkit': major
---

`createLibIndexFiles` returns a problem for a default export in a file directly in `src/` or `src/types/`, also when it is of the name of the file and beside the named export. It also returns one for a file of any other folder of `src/` that exports more than its own name (a type or helper beside it, a default export, `export *`); an internal file exports its own name, or nothing. A file of a lib exports one name, the name of the file. The task `index-ts` of devkit reads every file of `src/` for it, and fails a repo whose internal files do not follow it.
