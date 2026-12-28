---
'@bemoje/table': major
---

One function each way between objects and a table. The array package, which had its own, is gone.

- `objectsToTable` takes its headers as an option: `objectsToTable(objects, { headers })`. With none, the columns are the keys as first seen, no longer sorted. A property that is missing or `undefined` gives `undefined`, or the new option `emptyCell`: pass `emptyCell: ''` for what it gave before. `null` is kept, and the header row is a copy of your headers. It also takes the place of `arrObjectsToTable`.
- New `tableToObjects(rows, { headers, ignoreHeaders })`, in place of `iterateTableArrayAsObjects`, `arrTableToObjects` and `arrTableIterateAsObjects`. It returns an array, takes the first row as the headers when you give none, throws for a row that is longer or shorter than the headers, and makes an own key of a `__proto__` header. An ignored header that is not there is no error, as it was for `arrTableIterateAsObjects`.
