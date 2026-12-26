# @bemoje/md

Small functions for Markdown text: wrap and parse fenced code blocks, and parse tables.

[![TypeScript](https://img.shields.io/badge/TypeScript-5-blue)](https://www.typescriptlang.org/) [![Module](https://img.shields.io/badge/Module-ESM-yellow)](https://nodejs.org/api/esm.html)

## Exports

<!-- EXPORTS_START generated, overwritten -->

- [**mdParseCodeBlock**](./src/mdParseCodeBlock.ts): Parses the first fenced code block of a Markdown text. A block that is not closed runs to the end of the text.
- [**mdParseTable**](./src/mdParseTable.ts): Parses a Markdown table into its rows, the header first. As on GitHub, each row gets as many cells as the header.
- [**mdWrapCodeBlock**](./src/mdWrapCodeBlock.ts): Wraps code in a fenced Markdown code block, with a fence longer than any that the code holds.

<!-- EXPORTS_END -->

## Installation

```bash
npm install @bemoje/md
```

## Usage

````ts
import { mdParseCodeBlock, mdParseTable, mdWrapCodeBlock } from '@bemoje/md'

mdWrapCodeBlock('const a = 1', 'ts')
// => '```ts\nconst a = 1\n```'

mdParseCodeBlock('Run:\n```sh\nls\n```')
// => { language: 'sh', code: 'ls' }

mdParseTable('| a | b |\n|:--|--:|\n| 1 | x \\| y |')
// => [['a', 'b'], ['1', 'x | y']]
````

Code blocks are read as GitHub reads them outside quotes and lists: one in a quote, or indented four spaces or more, is not found. `mdParseTable` takes a text that is one table and leaves out its empty lines.
