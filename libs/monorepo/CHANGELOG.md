# @bemoje/monorepo

## 3.1.0

### Minor Changes

- 3dfecf8: The dependencies are upgraded to their latest versions, some of them by a major version, and that raises what the package needs:

  - `@bemoje/cli`, `@bemoje/date` and `@bemoje/decorators` use `enhanced-ms` 5, which is an ES module only. Loaded with `import` nothing changes. Loaded with `require()`, the package now needs Node 22.12 or newer, the first version in which `require()` loads an ES module.
  - `@bemoje/monorepo` uses `typescript` 6 (it was 5), `glob` 15 and `upath` 3.

  No change in the API. A duration that cannot be parsed, given to `lazyProp`, `memoizeSync` or `memoizeAsync`, counts as 0 as before.

### Patch Changes

- 3dfecf8: Internal refactoring only, for the rules of a newer `eslint-plugin-unicorn`: an `if`/`else` that only picks one of two values is written as a conditional expression. No change in behaviour or in the API.

## 3.0.2

### Patch Changes

- 551acf1: The package now includes source maps (`index.js.map` and `index.cjs.map`) that hold the TypeScript source. A debugger shows that source, and with `node --enable-source-maps` the stack trace of an error names the line in it.

## 3.0.1

### Patch Changes

- Build pipeline performance

## 3.0.0

### Major Changes

- 1441d7b: Replaced the `MonoRepo` class hierarchy with plain functions, and moved dependency analysis to dependency-cruiser.
  - **Removed:** `MonoRepo`, `Workspace` (the class), `File`, `TsFile`, `TestFile`, `TsCode`, `CodeBlock`, `AbstractBase`, `AbstractCode`, `ImportStatement`, `ImportKeywords`, `ImportSpecifiers` and `ModuleSpecifier`. `Workspace.depcheck()` is gone without a replacement: run depcheck or knip directly.
  - **Workspaces:** `getWorkspaces`, `readWorkspace` and `findWorkspace` return a `Workspace` as plain data. `getWorkspaceFiles`, `getWorkspaceSourceFiles` and `getWorkspaceTestFiles` list its files.
  - **Imports:** `getFileImports` and `getAllImports` return import statements parsed by `@mono/tscode`. `getAllImports` now takes workspaces instead of a `MonoRepo`. `getWorkspaceSelfImports` replaces `Workspace.incorrectlyImportedRepoWorkspaces`.
  - **Dependencies:** `createDependencyGraph` analyzes the repo with dependency-cruiser. `getWorkspaceDependencies`, `getWorkspaceDependencyProblems`, `getReachableModules` and `getImportsRecursively` read from the graph.
  - **`getImportsRecursively`:** `external` is now an object of package name to version range instead of an array of strings, built-in modules are listed without their `node:` prefix, and `filepaths` no longer contains `[CIRCULAR]` markers. Imports of another workspace's index file are followed into every file it exports, where they used to be traced by imported name.

### Minor Changes

- a3d0340: - Improved esm and cjs interop compatibility.
  - Pruned dependencies for better stability and performance.

### Patch Changes

- fix build pipeline

## 2.0.0

### Major Changes

- e3937a4: This is the initial major release batch for the @bemoje/mono workspace.
  - **Build & CI Overhaul:** Introduced hash-based build caching, updated Turbo configurations, integrated Publint / @arethetypeswrong/cli into the build pipeline, and refined test-coverage workflows.
  - **CLI Framework:** Major refactoring of `@mono/cli` providing unified API, robust hooks, validation, and subcommands. Updated `devkit` inner CLI to utilize the new toolset.
  - **Utilities & Libraries Update:** Migrated several utilities to `es-toolkit`, expanded typescript utilities (`AllKeys`, `CommonKeys`), added new async dependency queues, and expanded `@mono/monorepo` functionality.
  - **Code Quality:** Enforced stricter ESLint configurations, introduced `eslint-plugin-unicorn`, configured import splitting rules, and added pre-commit hooks via `lint-staged`.
  - **Apps:** Major updates to `linkedin-resume` introducing Markdown resume generation formats and interactive login flows. Implemented interactive clack prompts in `pkg-runner`.
