---
'@bemoje/excel': minor
---

`readExcelFile` gives `undefined`, no longer `null`, for an empty cell and for an error. With the new option `returnFirstSheet: true` it gives the rows of the first worksheet only. `writeExcelFile` takes `undefined` as an empty cell, as it takes `null`.
