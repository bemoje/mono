---
'@bemoje/table': major
---

One function each way between objects and a table, and the table functions of the array package, which is gone.

- `objectsToTable` takes its headers as an option: `objectsToTable(objects, { headers })`. With none, the columns are the keys as first seen, no longer sorted. A property that is missing or `undefined` gives `undefined`, or the new option `emptyCell`: pass `emptyCell: ''` for what it gave before. `null` is kept, and the header row is a copy of your headers. It also takes the place of `arrObjectsToTable`.
- New `tableToObjects(rows, { headers, ignoreHeaders })`, in place of `iterateTableArrayAsObjects`, `arrTableToObjects` and `arrTableIterateAsObjects`. It returns an array, takes the first row as the headers when you give none, throws for a row that is longer or shorter than the headers, and makes an own key of a `__proto__` header. An ignored header that is not there is no error, as it was for `arrTableIterateAsObjects`.
- New `tableEachToString`, in place of `arrTableEachToString`. It gives `''` for `null` too, which was the word `null`.
- New `tableRemoveColumns`, in place of `arrTableRemoveColumns`. It takes cells of any type, reads a header as text, and always returns a copy.
- New `tableToCsv(table, delimiter)`, in place of `arrTableToCsv`. A cell that holds the delimiter, a quote or a line break is quoted; it used to lose every `;` and its line breaks. `null` and `undefined` are empty cells. The third parameter is gone: to have no line break in a cell, replace it first. A delimiter that is not one character, or is a quote or a line break, throws.
- `parseCsvHeaderLine` does not split inside quotes, and makes one quote of two there, so it reads back what `tableToCsv` writes: `'"a;b";c'` gives `['a;b', 'c']`, where it gave `['"a', 'b"', 'c']`. `getHeadersFromCsvFile` of `@bemoje/fs` uses it. The package no longer depends on `@bemoje/string`.
