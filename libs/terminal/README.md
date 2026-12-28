# @bemoje/terminal

Terminal utilities for interactive prompts, tables and display management.

[![TypeScript](https://img.shields.io/badge/TypeScript-5-blue)](https://www.typescriptlang.org/) [![Module](https://img.shields.io/badge/Module-ESM-yellow)](https://nodejs.org/api/esm.html)

## Exports

<!-- EXPORTS_START generated, overwritten -->

- [**TableFormatter**](./src/TableFormatter.ts): Formats a 2D array representing a table.
- [**clearTerminal**](./src/clearTerminal.ts): Clears the screen of the terminal and its scrollback, and puts the cursor at the top, with escape sequences that the terminals of every system understand. No process is started for it. Nothing is written when the output is not a terminal (piped to a file or another program).
- [**confirmPrompt**](./src/confirmPrompt.ts): Prompts the user to confirm in the terminal: resolves true for `y` or `Y`, false for any other answer.

Types:

- [**FormatTableColors**](./src/types/FormatTableColors.ts): The functions that color each kind of text in a table formatted by TableFormatter.
- [**FormatTableOptions**](./src/types/FormatTableOptions.ts): Options for @see formatTable

<!-- EXPORTS_END -->

## Usage

### Interactive Prompts

```ts
import { confirmPrompt } from '@bemoje/terminal'

const isSure = await confirmPrompt('Are you sure you want to deploy?')
if (isSure) {
  // Proceed with deployment
}
```

### Screen Management

```ts
import { clearTerminal } from '@bemoje/terminal'

// Clears the terminal screen
clearTerminal()
```

### Tables

Formats a table (rows of cells, the first row the headers) as text with aligned columns, and with colors if asked:

```ts
import { TableFormatter } from '@bemoje/terminal'

const table = new TableFormatter(
  [
    ['name', 'age', 'active'],
    ['Alice', 30, true],
    ['Bob', 25, false],
  ],
  { color: true }
)

console.log(table.toString())
```
