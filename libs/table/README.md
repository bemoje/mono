# @bemoje/table

Utilities for tables of data: rows of objects, 2D arrays and CSV headers.

[![TypeScript](https://img.shields.io/badge/TypeScript-5-blue)](https://www.typescriptlang.org/) [![Module](https://img.shields.io/badge/Module-ESM-yellow)](https://nodejs.org/api/esm.html)

## Exports

<!-- EXPORTS_START generated, overwritten -->

- [**formatAsStringTable**](./src/formatAsStringTable.ts): Formats an array of objects into a string table with customizable column formatters.
- [**iterateTableArrayAsObjects**](./src/iterateTableArrayAsObjects.ts): Generator that iterates through a 2D table array, yielding objects with header keys and row values.
- [**objectsToTable**](./src/objectsToTable.ts): Convert an array of objects to a table.
- [**parseCsvHeaderLine**](./src/parseCsvHeaderLine.ts): Takes the first line of a CSV string and returns an array of column names.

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

### Table Iteration & Data Conversion

```ts
import { objectsToTable, iterateTableArrayAsObjects } from '@bemoje/table'

// Convert array of objects to a 2D array representation
const tableArray = objectsToTable([
  { id: 1, name: 'Alice' },
  { id: 2, name: 'Bob' },
])
// => [['id', 'name'], [1, 'Alice'], [2, 'Bob']]

// Iterate over the rows below the header row as objects
const iter = iterateTableArrayAsObjects(tableArray.slice(1), ['id', 'name'])
for (const obj of iter) {
  console.log(obj)
}
```

### CSV Headers

```ts
import { parseCsvHeaderLine } from '@bemoje/table'

// Extract headers from a CSV line
const headers = parseCsvHeaderLine('id,name,age', ',')
// => ['id', 'name', 'age']
```

To read them from a file, use `getHeadersFromCsvFile` of `@bemoje/fs`.
