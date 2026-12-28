# @bemoje/regex

Regular expression execution with the details of every match: index, groups, line and column.

[![TypeScript](https://img.shields.io/badge/TypeScript-5-blue)](https://www.typescriptlang.org/) [![Module](https://img.shields.io/badge/Module-ESM-yellow)](https://nodejs.org/api/esm.html)

## Exports

<!-- EXPORTS_START generated, overwritten -->

- [**rexec**](./src/rexec.ts): Easily perform regex 'exec' on a string. An iterable is returned which steps through the exec process and yields all the details you might need.
- [**rexecIterator**](./src/rexecIterator.ts): Returns an iterator over all matches of the given regular expression in the provided string. Each match includes its capturing groups.

Types:

- [**RexecResult**](./src/types/RexecResult.ts): A match found by rexec: where it is, its named groups and the matched text.

<!-- EXPORTS_END -->

## Installation

```bash
npm install @bemoje/regex
```

## Usage

### Rich Regex Execution

```ts
import { rexec } from '@bemoje/regex'

const regex = /(?<word>\w+)/g
const text = 'Hello World'

const results = rexec(regex, text)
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
import { rexec } from '@bemoje/regex'

const code = 'const a = 1\nconst b = 2\nconst c = 3'
const results = rexec(/const/g, code)

results.forEach((r) => {
  console.log(`Found "${r.match}" at line ${r.location[0]}, col ${r.location[1]}`)
})
// Found "const" at line 1, col 0
// Found "const" at line 2, col 0
// Found "const" at line 3, col 0
```
