# @bemoje/md

Small functions for Markdown text: wrap and parse fenced code blocks, and write and parse tables.

[![TypeScript](https://img.shields.io/badge/TypeScript-6-blue)](https://www.typescriptlang.org/) [![Module](https://img.shields.io/badge/Module-ESM-yellow)](https://nodejs.org/api/esm.html)

## Exports

<!-- EXPORTS_START generated, overwritten -->

- [**mdFormatTable**](./src/mdFormatTable.ts): Writes rows as a Markdown table, the first row as the header, the columns padded to one width. A `|` in a cell is written `\|` and a line break `<br>`, as GitHub reads them, so that it can be parsed back.
- [**mdParseCodeBlock**](./src/mdParseCodeBlock.ts): Parses the first fenced code block of a Markdown text. A block that is not closed runs to the end of the text.
- [**mdParseTable**](./src/mdParseTable.ts): Parses a Markdown table into its rows, the header first. As on GitHub, each row gets as many cells as the header.
- [**mdWrapCodeBlock**](./src/mdWrapCodeBlock.ts): Wraps code in a fenced Markdown code block, with a fence that no line of the code can end.

<!-- EXPORTS_END -->

## Installation

```bash
npm install @bemoje/md
```

## Usage

````ts
import { mdFormatTable, mdParseCodeBlock, mdParseTable, mdWrapCodeBlock } from '@bemoje/md'

mdWrapCodeBlock('const a = 1', 'ts')
// => '```ts\nconst a = 1\n```'

mdParseCodeBlock('Run:\n```sh\nls\n```')
// => { language: 'sh', code: 'ls' }

mdFormatTable([
  ['a', 'b'],
  ['1', 'x | y'],
])
// => '| a | b      |\n| - | ------ |\n| 1 | x \\| y |'

mdParseTable('| a | b |\n|:--|--:|\n| 1 | x \\| y |')
// => [['a', 'b'], ['1', 'x | y']]
````

Quotes, lists and HTML are not read: a code block in a quote, or indented four spaces or more, is not found, and one in an HTML comment is. Elsewhere code blocks are found as on GitHub. `mdParseTable` takes a text that is one table and leaves out its empty lines.
