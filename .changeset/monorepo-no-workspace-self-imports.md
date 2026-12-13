---
'@bemoje/monorepo': major
---

`getWorkspaceSelfImports` and the type `WorkspaceSelfImport` are gone: ESLint reports a self-import (`bemoje/no-self-imports` of `@bemoje/eslint`). `getMissingDependencyCommands` no longer adds a workspace to itself when it imports itself by its name.
