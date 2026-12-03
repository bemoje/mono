# @bemoje/tscode

TypeScript code processing utilities and AST helpers for imports, formatting, and linting.

[![TypeScript](https://img.shields.io/badge/TypeScript-5-blue)](https://www.typescriptlang.org/) [![Module](https://img.shields.io/badge/Module-ESM-yellow)](https://nodejs.org/api/esm.html)

## Exports

<!-- EXPORTS_START -->

- [**tsCrlfToLf**](./src/tsCrlfToLf.ts): Converts CRLF line endings to LF in TypeScript code. This function normalizes line endings from Windows-style (CRLF) to Unix-style (LF) for consistent processing across different operating systems.
- [**tsLintFilepath**](./src/tsLintFilepath.ts): Runs ESLint with auto-fix on a TypeScript file, suppressing any errors. This function attempts to automatically fix linting issues in the specified file using ESLint's auto-fix capability. Any errors during execution are silently ignored. The path reaches ESLint as one argument, also one with spaces.

<!-- EXPORTS_END -->

## Usage

### Import Parsing & Manipulation

```ts
import {
  parseImportStatement,
  importStatementGetKeywords,
  importStatementHasTypeKeyword,
  importStatementStripKeywords,
  tsExtractImports,
  tsStripImports,
  tsSortImports,
} from '@bemoje/tscode'

const importStr = "import type { A, B } from 'module'"

// Parse into structured data
const parsed = parseImportStatement(importStr)

// Check properties
importStatementHasTypeKeyword(importStr)
// => true

// Get named imports/exports keywords
importStatementGetKeywords(importStr)
// => ['A', 'B']

// Remove properties
importStatementStripKeywords(importStr, ['B'])
// => "import type { A } from 'module'"

// Find all import statements in a file
const sourceCode = `
import { X } from 'x'
const y = 1;
`
tsExtractImports(sourceCode)
// => ["import { X } from 'x'"]

// Strip imports from source code
tsStripImports(sourceCode)
// => "\nconst y = 1;\n"

// Sort imports in source code alphabetically
tsSortImports(sourceCode)
```

### Import Formatting

```ts
import { importStatementToOneLiner, importStatementToFormattedOneLiner } from '@bemoje/tscode'

const multiLine = `import {
  A,
  B
} from 'm'`

importStatementToOneLiner(multiLine)
// => "import { A, B } from 'm'"

importStatementToFormattedOneLiner(multiLine)
// => "import { A, B } from 'm'"
```

### Formatting Utilities

```ts
import { tsCrlfToLf, tsLintFilepath } from '@bemoje/tscode'

// Normalize line endings
tsCrlfToLf('line1\r\nline2')
// => 'line1\nline2'

// Applies basic fixes to a filepath specific to ts files if applicable
tsLintFilepath('path/to/file.tsx')
```
