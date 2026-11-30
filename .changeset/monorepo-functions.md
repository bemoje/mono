---
'@mono/monorepo': major
---

Replaced the `MonoRepo` class hierarchy with plain functions, and moved dependency analysis to dependency-cruiser.

- **Removed:** `MonoRepo`, `Workspace` (the class), `File`, `TsFile`, `TestFile`, `TsCode`, `CodeBlock`, `AbstractBase`, `AbstractCode`, `ImportStatement`, `ImportKeywords`, `ImportSpecifiers` and `ModuleSpecifier`. `Workspace.depcheck()` is gone without a replacement: run depcheck or knip directly.
- **Workspaces:** `getWorkspaces`, `readWorkspace` and `findWorkspace` return a `Workspace` as plain data. `getWorkspaceFiles`, `getWorkspaceSourceFiles` and `getWorkspaceTestFiles` list its files.
- **Imports:** `getFileImports` and `getAllImports` return import statements parsed by `@mono/tscode`. `getAllImports` now takes workspaces instead of a `MonoRepo`. `getWorkspaceSelfImports` replaces `Workspace.incorrectlyImportedRepoWorkspaces`.
- **Dependencies:** `createDependencyGraph` analyzes the repo with dependency-cruiser. `getWorkspaceDependencies`, `getWorkspaceDependencyProblems`, `getReachableModules` and `getImportsRecursively` read from the graph.
- **`getImportsRecursively`:** `external` is now an object of package name to version range instead of an array of strings, built-in modules are listed without their `node:` prefix, and `filepaths` no longer contains `[CIRCULAR]` markers. Imports of another workspace's index file are followed into every file it exports, where they used to be traced by imported name.
