# @bemoje/excel

Read and write `.xlsx` files: every worksheet by its name, with cells of their types.

## Exports

<!-- EXPORTS_START generated, overwritten -->

- [**readExcelFile**](./src/readExcelFile.ts): Reads every worksheet of an `.xlsx` file: its rows by its name, in the order of the file, but with the names that are whole numbers, as `2024`, first, as in any object. A formula is its result, a link and rich text are their text, an error is `null` and text is trimmed. Every row of a worksheet is as long as its widest.
- [**writeExcelFile**](./src/writeExcelFile.ts): Writes worksheets to an `.xlsx` file, replacing an existing one and making missing folders. Throws before anything is written for no worksheets, and for a name or a value that Excel does not take. Text stays text, also when it looks like a formula or a number. Excel shows a `Date` as its time in UTC.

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
    ['name', 'born', 'active'],
    ['Ada', new Date('1815-12-10T00:00:00Z'), false],
  ],
})

const { people } = await readExcelFile('people.xlsx')
```

A cell is a `string`, `number`, `boolean`, `Date` or `null`; for strings only, see `arrTableEachToString` of [`@bemoje/array`](https://www.npmjs.com/package/@bemoje/array). Reading trims text. Writing leaves control characters, but tabs and line breaks, out of text. A `Date` is UTC in the file: Excel shows its UTC time, and a time typed in Excel reads as that time in UTC.
