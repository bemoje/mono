# @bemoje/monorepo

Monorepo workspace management, package discovery, and TypeScript code processing utilities.

[![TypeScript](https://img.shields.io/badge/TypeScript-5-blue)](https://www.typescriptlang.org/) [![Module](https://img.shields.io/badge/Module-ESM-yellow)](https://nodejs.org/api/esm.html)

## Exports

<!-- EXPORTS_START -->

- [**SemanticExtnamePrefix**](./src/util/SemanticExtnamePrefix.ts): Constants for semantic filename prefixes used to categorize files by their purpose.
- [**SemanticExtnamePrefixDescriptions**](./src/util/SemanticExtnamePrefixDescriptions.ts): A record mapping semantic extname prefixes to their descriptions. - `d`: Declaration files - `test`: Vitest test suite files - `examples`: Files containing working and tested example usage code (included in git, but ignored by most repo tools) - `benchmark`: Benchmark files (included in git, but ignored by most repo tools) - `temp`: Temporary files (ignored by git, build, tests, etc.) - `wip`: Work in progress files (ignored by git, build, tests, etc.)
- [**createDependencyGraph**](./src/deps/createDependencyGraph.ts): Analyzes which files import what, using dependency-cruiser, and returns it as a graph of plain data. Imports are resolved the same way the repo's TypeScript code is: with the 'paths' of the tsconfig.json in the repo root and the 'exports' of package.json files. Files with a semantic extname prefix (examples, benchmarks, declarations etc.) are left out, and so are test files unless `includeTests` is set. Packages in node_modules are not followed. Analyzing a whole repo takes around a second, so create the graph once and pass it to the functions that read from it.
- [**findWorkspace**](./src/workspace/findWorkspace.ts): Finds a workspace by its package name, its directory name or its path relative to the repo root.
- [**findWorkspacePackageName**](./src/methods/findWorkspacePackageName.ts): Finds the full package name for a workspace given a partial name: its package name, its directory name or its path from the repo root.
- [**getAllImports**](./src/imports/getAllImports.ts): Parses the import statements of every source file in the given workspaces.
- [**getAllWorkspacePackageJsonPaths**](./src/methods/getAllWorkspacePackageJsonPaths.ts): Gets all workspace package.json file paths, relative to the repo root.
- [**getAllWorkspacePackageJsons**](./src/methods/getAllWorkspacePackageJsons.ts): Gets all workspace package.json contents.
- [**getAllWorkspacePackageNames**](./src/methods/getAllWorkspacePackageNames.ts): Gets all workspace package names.
- [**getAllWorkspacePaths**](./src/methods/getAllWorkspacePaths.ts): Returns an array of all workspace directory paths, relative to the repo root.
- [**getDependencyName**](./src/deps/getDependencyName.ts): Returns the package name part of a module specifier.
- [**getExternalDependencyVersions**](./src/deps/getExternalDependencyVersions.ts): Maps every package the given modules import to a caret range of its installed version, ready to be put in the 'dependencies' of a package.json. Sorted by package name. If a package ships no types of its own and its `
- [**getFileImports**](./src/imports/getFileImports.ts): Reads a TypeScript file and parses its import statements.
- [**getImportedPackageNames**](./src/deps/getImportedPackageNames.ts): Lists the names of the packages that the given files import, sorted, using dependency-cruiser: every `import`, `import()`, `require()` and type import of a package, in the files and in the files they import by relative path. The modules of node are left out. A package is named whether it is installed or not. Unlike `createDependencyGraph` it also reads built files (a 'dist' directory, declaration files), so it tells what a published package has to list as its dependencies.
- [**getImportsRecursively**](./src/deps/getImportsRecursively.ts): Follows the imports of the given entry points through the repo and lists what is depended on along the way.
- [**getReachableModules**](./src/deps/getReachableModules.ts): Returns the given modules and every module they import, directly or through other modules, in the order they are discovered. Each module is returned once.
- [**getRepoRootDirpath**](./src/util/getRepoRootDirpath.ts): Get the root directory path of the monorepo: the closest directory, from the given one and up, whose package.json has 'workspaces' patterns.
- [**getRootPackageJson**](./src/methods/getRootPackageJson.ts): Reads the repository's root package.json file.
- [**getRootPackageJsonPath**](./src/methods/getRootPackageJsonPath.ts): Gets the absolute path to the repository's package.json file.
- [**getTsconfigPaths**](./src/util/getTsconfigPaths.ts): Reads the 'compilerOptions.paths' of the tsconfig.paths.json file in the repo root. Returns an empty object if the file does not exist.
- [**getWorkspaceDependencies**](./src/deps/getWorkspaceDependencies.ts): Lists what the source files of a workspace depend on: node built-ins, packages and other workspaces. Test files are not counted.
- [**getWorkspaceDependencyProblems**](./src/deps/getWorkspaceDependencyProblems.ts): Compares what the files of a workspace import with what its package.json lists, and returns what does not add up. Returns undefined if there are no problems. A dependency is not reported as missing if the root package.json lists it, or if it is one of the 'paths' in the tsconfig.paths.json of the repo root.
- [**getWorkspaceDirpaths**](./src/util/getWorkspaceDirpaths.ts): Get all workspace directory paths by reading the workspace patterns from the root package.json. The paths are relative to the repo root.
- [**getWorkspaceExports**](./src/workspace/getWorkspaceExports.ts): Lists what the entry file (src/index.ts) of each given workspace exports, as TypeScript sees it: every name, through every `export * from` and `export { } from`, each with the file that declares it. No code is run. One TypeScript program is made for all the workspaces together, which takes a second or two for a whole repo. So give all the workspaces in one call. A workspace without a src/index.ts has no exports.
- [**getWorkspaceFiles**](./src/workspace/getWorkspaceFiles.ts): Lists the absolute paths of all TypeScript files in the 'src' directory of a workspace, sorted. This includes test files and other files with a semantic extname prefix. Filter with `isSourceFile` or `isTestFile`, or use `getWorkspaceSourceFiles` or `getWorkspaceTestFiles`.
- [**getWorkspaceModules**](./src/deps/getWorkspaceModules.ts): Returns the modules of the dependency graph that belong to the given workspace.
- [**getWorkspaceSelfImports**](./src/imports/getWorkspaceSelfImports.ts): Finds the imports in a workspace's files that import the workspace itself by its package name. Such imports should be relative instead. The suggested replacement points at the source file named after the first imported name, if there is one. Otherwise it points at the workspace's src/index file.
- [**getWorkspaceSourceFiles**](./src/workspace/getWorkspaceSourceFiles.ts): Lists the absolute paths of the source files of a workspace: the TypeScript files in its 'src' directory that have no semantic extname prefix. So no test files, example files, declaration files etc.
- [**getWorkspaceTestFiles**](./src/workspace/getWorkspaceTestFiles.ts): Lists the absolute paths of the test files (_.test._) in the 'src' directory of a workspace.
- [**getWorkspaces**](./src/workspace/getWorkspaces.ts): Reads every workspace matched by the 'workspaces' patterns of the root package.json. The repo root itself is not included.
- [**hasExtnamePrefix**](./src/util/hasExtnamePrefix.ts): Checks if a file path has any of the specified semantic extension prefixes (e.g., .test.ts).
- [**isSourceFile**](./src/util/isSourceFile.ts): Whether the file is a source file: located in a 'src' directory and without a semantic extname prefix. So not a test file, example file, declaration file etc.
- [**isTestFile**](./src/util/isTestFile.ts): Whether the file is a test file, e.g. 'foo.test.ts'.
- [**readWorkspace**](./src/workspace/readWorkspace.ts): Reads the package.json of a workspace directory and returns the workspace as plain data.
- [**resolveModuleImportPath**](./src/util/resolveModuleImportPath.ts): Returns the resolved import path (relative from repo root)
- [**semverVersionBump**](./src/util/semverVersionBump.ts): Bumps the semantic versioning (SemVer) of a given version string or array based on the specified level. The function supports 'major', 'minor', and 'patch' levels.
- [**summarizeDependencies**](./src/deps/summarizeDependencies.ts): Lists the names of everything the given modules import directly, grouped by kind.

<!-- EXPORTS_END -->

## Usage

Everything is a plain function that takes and returns plain data. Nothing has to be instantiated first, and each function reads only what it needs.

### Workspaces and their files

```ts
import { findWorkspace, getWorkspaceSourceFiles, getWorkspaces } from '@bemoje/monorepo'

// Every workspace matched by the 'workspaces' patterns of the root package.json
const workspaces = getWorkspaces()
console.log(workspaces.map((ws) => ws.name))

// A single workspace, by package name, directory name or path
const ws = findWorkspace('string', workspaces)
if (ws) {
  console.log(ws.name) // '@bemoje/string'
  console.log(ws.relativePath) // 'libs/string'
  console.log(ws.packageJson.dependencies)
  console.log(getWorkspaceSourceFiles(ws)) // absolute paths, without tests and examples
}
```

### Import statements

Import statements are parsed with `@bemoje/tscode`.

```ts
import { getAllImports, getFileImports } from '@bemoje/monorepo'

for (const { statement } of getFileImports('libs/string/src/lib/strRepeat.ts')) {
  console.log(statement.modulePath.path, statement.getNames())
}

// The import statements of every source file in the repo
const imports = getAllImports()
```

### Dependencies

Which files import what is analyzed by [dependency-cruiser](https://github.com/sverweij/dependency-cruiser). `createDependencyGraph` runs it with the repo's tsconfig paths and returns the result as plain data. Analyzing a whole repo takes around a second, so create the graph once and pass it to the functions that read from it.

```ts
import {
  createDependencyGraph,
  getImportsRecursively,
  getWorkspaceDependencies,
  getWorkspaceDependencyProblems,
} from '@bemoje/monorepo'

const graph = await createDependencyGraph({ includeTests: true })

for (const ws of graph.workspaces) {
  // { builtin: ['fs'], external: ['upath'], internal: ['@bemoje/path'] }
  console.log(ws.name, getWorkspaceDependencies(ws, graph))

  // The same, but following the imports into other workspaces
  console.log(getWorkspaceDependencies(ws, graph, { recursive: true }))

  // { unused: [...], missing: [...], missingDev: [...] } or undefined
  console.log(getWorkspaceDependencyProblems(ws, graph))
}

// Everything that is reached from an entry point, and what it depends on
const { filepaths, local, recursive } = await getImportsRecursively(['libs/string/src/index.ts'], { graph })
console.log(local.external) // { 'es-toolkit': '^1.45.1' }
```

The graph itself is a `Map` of modules by their path relative to the repo root. Each module lists its dependencies with a `kind`: `local`, `workspace`, `external`, `builtin` or `unresolved`.

```ts
const module = graph.modules.get('libs/string/src/lib/strRepeat.ts')
console.log(module?.dependencies.filter((dep) => dep.kind === 'external').map((dep) => dep.name))
```
