# @bemoje/excel

Read and write `.xlsx` files: every worksheet by its name, with typed cells.

## Exports

<!-- EXPORTS_START generated, overwritten -->

- [**readExcelFile**](./src/readExcelFile.ts): Reads the rows of every worksheet of an `.xlsx` file, by its name. They are in the order of the file, but names that are whole numbers, as `2024`, come first, as in any object. A formula is its result, a link and rich text are their text, text is trimmed, and an empty cell and an error are `undefined`. Every row of a worksheet is as long as its widest. Asked for the first sheet only, it gives just the rows of that one.
- [**writeExcelFile**](./src/writeExcelFile.ts): Writes worksheets to an `.xlsx` file, replacing an existing one and making missing directories. Throws before anything is written for no worksheets, and for a name or a value that Excel does not take. Text stays text, also when it looks like a formula or a number. Excel shows a `Date` as its time in UTC.

Types:

- [**ExcelCell**](./src/types/ExcelCell.ts): What a cell of an `.xlsx` file holds, as it is written. An empty cell is `null`, and `undefined` when it is read.

<!-- EXPORTS_END -->

## Installation

```bash
npm install @bemoje/excel
```

## Usage

```ts
import { readExcelFile, writeExcelFile } from '@bemoje/excel'

await writeExcelFile('people.xlsx', {
  people: [
    ['name', 'joined', 'active'],
    ['Ada', new Date('2024-05-06T07:08:09Z'), true],
  ],
})

const { people } = await readExcelFile('people.xlsx')
```

A cell is a `string`, `number`, `boolean` or `Date`. An empty cell is `undefined` when read, and `null` or `undefined` when written; for strings only, see `tableEachToString` of [`@bemoje/table`](https://www.npmjs.com/package/@bemoje/table).

- **Text** is trimmed when read. When written, it loses control characters other than tabs and line breaks, and a CRLF in it reads back as LF.
- **A `Date`** is UTC in the file: Excel shows its UTC time, and a time typed in Excel reads as that time in UTC. A cell with only a time, or a duration, counts from 1899-12-31 (from 1904-01-01 in a workbook with the 1904 date system). A date before 1900 reads back the same, but Excel shows it as `########`.
