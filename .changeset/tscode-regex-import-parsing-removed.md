---
'@bemoje/tscode': major
---

The import parsing by regular expressions is removed. It missed imports that TypeScript reads (an indented one, the second of two on one line) and threw on others (an import with attributes). Read imports with TypeScript's parser instead (`ts.createSourceFile`), or with `getFileImports` of `@bemoje/monorepo`.

- **Removed:** `parseImportStatement` and its type `ImportStatement`, `tsExtractImports` and its type `TsExtractImportsResult`, `tsSortImports`, `tsStripImports`, `importStatementGetKeywords`, `importStatementHasTypeKeyword`, `importStatementStripKeywords`, `importStatementToOneLiner` and `importStatementToFormattedOneLiner`.
- `@bemoje/tscode` no longer depends on `@bemoje/regex` and `strip-comments`.
- `tsCrlfToLf` and `tsLintFilepath` stay as they were.
