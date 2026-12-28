# @bemoje/table

Utilities for tables of data: rows of objects, 2D arrays and CSV.

[![TypeScript](https://img.shields.io/badge/TypeScript-5-blue)](https://www.typescriptlang.org/) [![Module](https://img.shields.io/badge/Module-ESM-yellow)](https://nodejs.org/api/esm.html)

## Exports

<!-- EXPORTS_START generated, overwritten -->

- [**formatAsStringTable**](./src/formatAsStringTable.ts): Formats an array of objects into a string table with customizable column formatters.
- [**objectsToTable**](./src/objectsToTable.ts): A table of the objects: the header row, then a row for each object. With no `headers`, the columns are the keys of the objects as first seen. A property that is missing or `undefined` gives `emptyCell`; `null` is kept.
- [**parseCsvHeaderLine**](./src/parseCsvHeaderLine.ts): The column names of the header line of a CSV text, as `tableToCsv` writes it: a delimiter inside quotes is part of the name, and doubled quotes there are one quote. Whitespace around a name is left out, but not inside its quotes. A quote that is never closed is a character as any other.
- [**tableEachToString**](./src/tableEachToString.ts): A copy of a table with the text of each cell, `''` for `null` and `undefined`.
- [**tableRemoveColumns**](./src/tableRemoveColumns.ts): A copy of a table without the columns of the given headers. The first row holds the headers, read as text. Every column of a header is removed, and a header that is not there is no error.
- [**tableToCsv**](./src/tableToCsv.ts): The CSV text of a table: a line for each row, `null` and `undefined` as an empty cell. A cell that holds the delimiter, a quote or a line break is quoted, and its quotes are doubled, so that a CSV reader gives the text of each cell back. A byte order mark is not written. Excel needs one to read letters as `æ`: `'\uFEFF' + tableToCsv(table)`. For the same reason one that the first cell starts with is left as it is, and a CSV reader takes it for that of the file.
- [**tableToObjects**](./src/tableToObjects.ts): An object for each row, by the headers. With no `headers`, the first row holds them, as in what `objectsToTable` gives. A header is always an own key, `__proto__` too, and of equal headers the last wins.

Types:

- [**FormatAsStringTableOptions**](./src/types/FormatAsStringTableOptions.ts): Options of formatAsStringTable: the rows, the formatters of named columns and a default formatter.

<!-- EXPORTS_END -->

## Usage

### Table Formatting

```ts
import { formatAsStringTable } from '@bemoje/table'

const rows = formatAsStringTable({
  data: [
    { name: 'Alice', age: 30, active: true },
    { name: 'Bob', age: 25, active: false },
  ],
  // What turns every value that is not a string into one
  defaultFormatter: { format: (value) => String(value) },
  // What a key gets in its place
  stringFormatters: [{ key: 'age', format: (age) => `${age} years` }],
})
// => [{ name: 'Alice', age: '30 years', active: 'true' }, { name: 'Bob', age: '25 years', active: 'false' }]
```

To print a table in a terminal, with aligned columns and colors, use `TableFormatter` of `@bemoje/terminal`.

### Objects to a Table and Back

```ts
import { objectsToTable, tableToObjects } from '@bemoje/table'

// The columns are the keys as first seen, or `headers`
const table = objectsToTable(
  [
    { id: 2, name: 'Bob' },
    { id: 1, name: 'Alice', city: 'Oslo' },
  ],
  { emptyCell: '' }
)
// => [['id', 'name', 'city'], [2, 'Bob', ''], [1, 'Alice', 'Oslo']]

// The first row holds the headers, unless you give `headers`
tableToObjects(table, { ignoreHeaders: ['city'] })
// => [{ id: 2, name: 'Bob' }, { id: 1, name: 'Alice' }]
```

### Cells, Columns and CSV

```ts
import { tableEachToString, tableRemoveColumns, tableToCsv } from '@bemoje/table'

const table = [
  ['id', 'name', 'note'],
  [1, 'Ann', 'a;b'],
  [2, 'Bo', null],
]
tableEachToString(table)[2] // ['2', 'Bo', '']
tableRemoveColumns(table, 'id', 'note') // [['name'], ['Ann'], ['Bo']]

// A cell that holds the delimiter, a quote or a line break is quoted
tableToCsv(table) // 'id;name;note\n1;Ann;"a;b"\n2;Bo;'
```

`readCsvFile` of `@bemoje/spreadsheet` reads the CSV back.

### CSV Headers

```ts
import { parseCsvHeaderLine } from '@bemoje/table'

// Extract headers from a CSV line
const headers = parseCsvHeaderLine('id,name,age', ',')
// => ['id', 'name', 'age']

// A quoted name may hold the delimiter, as tableToCsv writes it
parseCsvHeaderLine('id;"a;b"')
// => ['id', 'a;b']
```

To read them from a file, use `getHeadersFromCsvFile` of `@bemoje/fs`.
