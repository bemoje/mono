---
'@bemoje/monorepo': patch
'@bemoje/devkit': patch
---

A TSDoc comment written on one line (`/** text */`) counts: `tsDocExtractAllComments` did not find it, so `getNamedExportTsDocSummary`, `checkLibsTsDoc` and `missing-tsdoc-files` reported the export as having no TSDoc. A plain `/* ... */` block before a TSDoc comment no longer shifts where that comment ends.
