---
'@bemoje/monorepo': major
---

`getWorkspaceSelfImports`, the type `WorkspaceSelfImport` and the fields `specifierStart` and `specifierEnd` of `FileImport` are gone: ESLint reports a self-import (`bemoje/no-self-imports` of `@bemoje/eslint`). `getMissingDependencyCommands` no longer adds a workspace to itself when it imports itself by its name.
