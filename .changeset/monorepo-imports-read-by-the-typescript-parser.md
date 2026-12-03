---
'@bemoje/monorepo': major
'@bemoje/devkit': minor
---

The imports of a file are read by TypeScript's parser. They were found with regular expressions, which missed an indented import and the second of two imports on one line, threw on an import with attributes (`with { type: 'json' }`), and counted a comment inside a multi-line import as a name.

For `@bemoje/monorepo`:

- **Changed:** `getFileImports` returns a `FileImport` for each `import`, `export ... from`, `import()` and `require()` of a string, in the order they are in the file: `kind`, `specifier`, `specifierType` (`builtin`, `package`, `relative` or `absolute`), `defaultName`, `namespaceName`, `named` (each with `name`, `propertyName` when aliased, and `isTypeOnly`), `isTypeOnly` of the statement, `code` as it is written, and where the statement (`start`, `end`) and the specifier (`specifierStart`, `specifierEnd`) are in the file. It replaces the `statement` of `@bemoje/tscode`, and the type is `@bemoje/monorepo/FileImport`. `@bemoje/monorepo` no longer depends on `@bemoje/tscode`.
- **Changed:** `WorkspaceSelfImport` is a `FileImport` with `withValue`, the relative specifier to put where the package name is. `statement`, `fixedStatement` and `replaceValue` are gone: replace the text from `specifierStart` to `specifierEnd`. `getWorkspaceSelfImports` also finds `export ... from`, `import()` and `require()` of the workspace's own name, and points a namespace import at the index file, not at a file named like the namespace.
- **Removed:** `getTopImports` and `getAllImports`. They were for one report, which is gone: map `getFileImports` over the source files of the workspaces instead.
- Fixed: `getLocalImportClosure` followed an import in a comment or in a string, did not follow `require()`, and left out an import of `type` names alone in braces (`import { type A } from './a'`), which with `verbatimModuleSyntax` still loads the module.

For `@bemoje/devkit`:

- `fix-workspace-imports` rewrites only the module name of each import, where the parser found it, so the layout, the comments and the attributes of the statement stay as they are. It also fixes an `export ... from`, an `import()` and a `require()` of the workspace's own name, two imports on one line and an indented one. When a file has changed since it was read, nothing in that file is rewritten.
- The code of a task that runs from source includes a module imported for `type` names alone in braces, as that module still runs, and no longer a file named in a comment.
- **Removed:** the commands `fix-vitest-imports` and `list-top-import-statements`. Neither was needed any longer.
- The description of `list-import-statements` says what it prints: an import statement for each value export of every lib.
