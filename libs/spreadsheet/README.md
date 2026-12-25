# @bemoje/spreadsheet

Regular expression execution with the details of every match: index, groups, line and column.

[![TypeScript](https://img.shields.io/badge/TypeScript-5-blue)](https://www.typescriptlang.org/) [![Module](https://img.shields.io/badge/Module-ESM-yellow)](https://nodejs.org/api/esm.html)

## Exports

<!-- EXPORTS_START generated, overwritten -->

- [**A1ToColRow**](./src/A1ToColRow.ts): Converts an A1 notation string to a column-row pair.
- [**colRowToA1**](./src/colRowToA1.ts): Converts a column and row index to A1 notation.
- [**colToLetter**](./src/colToLetter.ts): Converts a column number to a column letter (e.g. 1 => 'A', 27 => 'AA').
- [**letterToCol**](./src/letterToCol.ts): Converts a column letter (e.g., A, B, C, ..., Z, AA, AB, ...) to a column number.

<!-- EXPORTS_END -->

## Installation

```bash
npm install @bemoje/spreadsheet
```

## Usage

### Rich Regex Execution

```ts
import { rexec } from '@bemoje/spreadsheet'

const spreadsheet = /(?<word>\w+)/g
const text = 'Hello World'

const results = rexec(spreadsheet, text)
// [
//   {
//     index: 0,
//     lastIndex: 5,
//     match: 'Hello',
//     groups: { word: 'Hello' },
//     location: [1, 0]       // [line, column]
//   },
//   {
//     index: 6,
//     lastIndex: 11,
//     match: 'World',
//     groups: { word: 'World' },
//     location: [1, 6]
//   }
// ]
```

### Line and Column Tracking

```ts
import { rexec } from '@bemoje/spreadsheet'

const code = 'const a = 1\nconst b = 2\nconst c = 3'
const results = rexec(/const/g, code)

results.forEach((r) => {
  console.log(`Found "${r.match}" at line ${r.location[0]}, col ${r.location[1]}`)
})
// Found "const" at line 1, col 0
// Found "const" at line 2, col 0
// Found "const" at line 3, col 0
```
