# @bemoje/table

Utilities for tables of data: rows of objects, 2D arrays and CSV headers.

[![TypeScript](https://img.shields.io/badge/TypeScript-5-blue)](https://www.typescriptlang.org/) [![Module](https://img.shields.io/badge/Module-ESM-yellow)](https://nodejs.org/api/esm.html)

## Exports

<!-- EXPORTS_START generated, overwritten -->

- [**formatAsStringTable**](./src/formatAsStringTable.ts): Formats an array of objects into a string table with customizable column formatters.
- [**objectsToTable**](./src/objectsToTable.ts): A table of the objects: the header row, then a row for each object. With no `headers`, the columns are the keys of the objects as first seen. A property that is missing or `undefined` gives `emptyCell`; `null` is kept.
- [**parseCsvHeaderLine**](./src/parseCsvHeaderLine.ts): Takes the first line of a CSV string and returns an array of column names.
- [**tableToObjects**](./src/tableToObjects.ts): An object for each row, by the headers. With no `headers`, the first row holds them, as in what `objectsToTable` gives. A header is always an own key, `__proto__` too, and of equal headers the last wins.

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

### CSV Headers

```ts
import { parseCsvHeaderLine } from '@bemoje/table'

// Extract headers from a CSV line
const headers = parseCsvHeaderLine('id,name,age', ',')
// => ['id', 'name', 'age']
```

To read them from a file, use `getHeadersFromCsvFile` of `@bemoje/fs`.
