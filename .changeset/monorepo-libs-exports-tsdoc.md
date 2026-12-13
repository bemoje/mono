---
'@bemoje/monorepo': major
---

`checkLibsTsDoc` is now `getLibsExportsTsDoc`, which returns the exports with their summaries and checks nothing: `notDocumented`, `notInDedicatedFile`, its ignore comment, `LibExportTsDoc.hasOwnFile` and the type `LibsTsDocCheck` are gone. ESLint checks the TSDoc now.
