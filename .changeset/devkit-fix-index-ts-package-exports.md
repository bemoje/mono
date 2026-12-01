---
'@bemoje/devkit': minor
---

`fix-index-ts` again keeps the `exports` of each lib's `package.json` up to date: `"."` for the index, and one entry for every other source file under its own name (`"./entriesOf": "./src/entriesOf.ts"`), so that a file can be imported by itself. A file that exports nothing gets an entry too, since the index leaves it out. The `package.json` is rewritten only when the entries differ.
