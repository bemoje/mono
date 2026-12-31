# @bemoje/spreadsheet

Spreadsheet utilities: read CSV files, and convert between column numbers, column letters and A1 notation.

[![TypeScript](https://img.shields.io/badge/TypeScript-6-blue)](https://www.typescriptlang.org/) [![Module](https://img.shields.io/badge/Module-ESM-yellow)](https://nodejs.org/api/esm.html)

## Exports

<!-- EXPORTS_START generated, overwritten -->

- [**A1ToColRow**](./src/A1ToColRow.ts): Converts an A1 notation string to a column-row pair.
- [**colRowToA1**](./src/colRowToA1.ts): Converts a column and row index to A1 notation.
- [**colToLetter**](./src/colToLetter.ts): Converts a column number to a column letter (e.g. 1 => 'A', 27 => 'AA').
- [**letterToCol**](./src/letterToCol.ts): Converts a column letter (e.g., A, B, C, ..., Z, AA, AB, ...) to a column number.
- [**readCsvFile**](./src/readCsvFile.ts): Reads a CSV file and parses it into an array of objects.
- [**streamCsvFile**](./src/streamCsvFile.ts): Opens a CSV file as a stream of its rows.

Types:

- [**CsvFileOptions**](./src/types/CsvFileOptions.ts): The options of csv-parser, without the raw one: with it, the headers of the file give an empty object for every row.

<!-- EXPORTS_END -->

## Installation

```bash
npm install @bemoje/spreadsheet
```

## Usage

### CSV files

The options are those of [csv-parser](https://www.npmjs.com/package/csv-parser), without `raw`: with the headers of the file, it reads every row as `{}`.

```ts
import { readCsvFile, streamCsvFile } from '@bemoje/spreadsheet'

await readCsvFile('people.csv', { separator: ';' }) // [{ name: 'Ada', age: '36' }]

// name the type of a row when the options change it; it is not checked
await readCsvFile<{ name: string; age: number }>('people.csv', {
  separator: ';',
  mapValues: ({ header, value }) => (header === 'age' ? Number(value) : value),
}) // [{ name: 'Ada', age: 36 }]

// row by row
for await (const row of await streamCsvFile('people.csv', { separator: ';' })) {
  console.log(row) // { name: 'Ada', age: '36' }
}
```

### A1 notation

Columns and rows are counted from 1, or from 0 with `{ zeroIndexed: true }`.

```ts
import { A1ToColRow, colRowToA1, colToLetter, letterToCol } from '@bemoje/spreadsheet'

colToLetter(27) // 'AA'
letterToCol('AA') // 27
colRowToA1([3, 10]) // 'C10'
A1ToColRow('C10') // [3, 10]

// zero-based
colToLetter(0, { zeroIndexed: true }) // 'A'
letterToCol('A', { zeroIndexed: true }) // 0
colRowToA1([2, 9], { zeroIndexed: true }) // 'C10'
A1ToColRow('C10', { zeroIndexed: true }) // [2, 9]
```
