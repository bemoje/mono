---
'@bemoje/monorepo': minor
---

- `getWorkspaceSelfImports` also gives each import statement as it is in the file (`statement`) and as it should be (`fixedStatement`), so a caller can replace that one statement and nothing else in the file.
- `createLibIndexFiles` gives `export {}` as the index of a lib that exports nothing: an empty file is not a module, so the lib's index test could not import it.
