# @bemoje/monorepo

Monorepo workspace management, package discovery, and TypeScript code processing utilities.

[![TypeScript](https://img.shields.io/badge/TypeScript-5-blue)](https://www.typescriptlang.org/) [![Module](https://img.shields.io/badge/Module-ESM-yellow)](https://nodejs.org/api/esm.html)

## Exports

<!-- EXPORTS_START -->

- [**SemanticExtnamePrefix**](./src/util/SemanticExtnamePrefix.ts): Constants for semantic filename prefixes used to categorize files by their purpose.
- [**SemanticExtnamePrefixDescriptions**](./src/util/SemanticExtnamePrefixDescriptions.ts): A record mapping semantic extname prefixes to their descriptions. - `d`: Declaration files - `test`: Vitest test suite files - `examples`: Files containing working and tested example usage code (included in git, but ignored by most repo tools) - `benchmark`: Benchmark files (included in git, but ignored by most repo tools) - `temp`: Temporary files (ignored by git, build, tests, etc.) - `wip`: Work in progress files (ignored by git, build, tests, etc.)
- [**checkLibsTsDoc**](./src/tsdoc/checkLibsTsDoc.ts): Checks the TSDoc of the libs: every export that is there when the code runs (`getLibsExports`) has to be declared in a file named after it, and has to have a TSDoc summary there.
- [**createAppPublishedPackageJson**](./src/build/createAppPublishedPackageJson.ts): The package.json that an app is published with: the app's own package.json, without what only the repo needs (scripts, the settings of devkit, devDependencies, packageManager and publishConfig), with the author, license and repository of the root, a bin named after the app's directory that points to `<dirname>.mjs`, and as files the bundle, its source map, that bin file and the copied files. Its dependencies are the external ones alone, with the ranges the app lists. A workspace of the repo is left out of the peer dependencies, peerDependenciesMeta and optionalDependencies: it is in the bundle.
- [**createBuildRecord**](./src/build/createBuildRecord.ts): Tells whether the finished build of a workspace, in .dist (`getWorkspaceDistDirpath`), is a build of the files as they are now, so that a build which would give the same result can be left out. Nothing is hashed here: git is asked. What is left in the workspace's own dist folder (a build that failed a check) does not count. A build that is made while git sees no change in the files it reads leaves the commit it was made at in it. As long as git sees no difference between that commit and the files on disk, that build is current. A build made from files with changes that are not committed leaves no commit, so the next build is always made. The files are the workspace's folder, the folder of every workspace it depends on, however deep, and the shared inputs. That is more than a build reads (tests, changelogs), so that nothing it does read is left out.
- [**createDependencyGraph**](./src/deps/createDependencyGraph.ts): Analyzes which files import what, using dependency-cruiser, and returns it as a graph of plain data. Imports are resolved the same way the repo's TypeScript code is: with the 'paths' of the tsconfig.json in the repo root and the 'exports' of package.json files. Files with a semantic extname prefix (examples, benchmarks, declarations etc.) are left out, and so are test files unless `includeTests` is set. Packages in node_modules are not followed, unless `followPackages` is set. Analyzing a whole repo takes around a second, so create the graph once and pass it to the functions that read from it.
- [**createLibIndexFiles**](./src/workspace/createLibIndexFiles.ts): Computes the barrel file of a lib (src/index.ts), its test, and the `exports` of its package.json, from the files in its src folder. Nothing is written. Left out are tests and the other files with a semantic extname prefix (`.test.`, `.examples.`, `.wip.` etc.), and the files in a folder named `internal`, `test`, `old` or `examples`. A folder with an index.ts of its own is exported as that folder. A file that exports nothing is not in the index (`export *` from it would only run it), but it is in the `exports`, which leaves a way to load it by itself.
- [**createLibPublishedPackageJson**](./src/build/createLibPublishedPackageJson.ts): The package.json that a lib is published with. It is written from the lib's own package.json and the root package.json: name, version, description, sideEffects, keywords, the dependencies and peer dependencies, and the author, license and repository of the root, and the node range of the root's engines. Its code is in lib/, as ESM only, with a declaration file. CommonJS loads it with require() on node 22.12 and later. It exports the package itself and the subpaths that the `exports` of the lib's package.json name (`<name>/<fn>`, which `fix-index-ts` writes, one for each file of the lib), and no other: the same names resolve from npm as in the repo. Each of them is the whole package, since the lib is built into one file. The dependencies are those of the lib's package.json, a lib of the repo with the range its `workspace:` range stands for, and what the built files import from the root's dependencies. Of each dependency whose types are in an `@types` package that the lib or the root lists, that package too.
- [**findPackageBin**](./src/run/findPackageBin.ts): The bin file of an installed package, as an absolute path: the file that the `bin` of the package's package.json names. The package is looked for in the node_modules of the given directory, then of each directory above it, as node looks for it. Run it with node (`node <file>`): no shell and no .cmd file is between the caller and the tool, so each argument reaches the tool as it is, also on Windows.
- [**findWorkspace**](./src/workspace/findWorkspace.ts): Finds a workspace by its package name, its directory name or its path relative to the repo root.
- [**findWorkspaceDependencyCycle**](./src/workspace/findWorkspaceDependencyCycle.ts): A cycle among the workspaces that a workspace depends on as a package does (its dependencies and peerDependencies, and theirs): the names on it in order, with the first one again at the end (`a, b, a`). Undefined when there is none. Such a package would install the same packages over and over, so a lib that is in one cannot be published.
- [**findWorkspacePackageName**](./src/methods/findWorkspacePackageName.ts): Finds the full package name for a workspace given a partial name: its package name, its directory name or its path from the repo root.
- [**getAllImports**](./src/imports/getAllImports.ts): Parses the import statements of every source file in the given workspaces.
- [**getAllWorkspacePackageJsonPaths**](./src/methods/getAllWorkspacePackageJsonPaths.ts): Gets all workspace package.json file paths, relative to the repo root.
- [**getAllWorkspacePackageJsons**](./src/methods/getAllWorkspacePackageJsons.ts): Gets all workspace package.json contents: those of `getWorkspaces`.
- [**getAllWorkspacePackageNames**](./src/methods/getAllWorkspacePackageNames.ts): Gets all workspace package names: those of `getWorkspaces`.
- [**getAllWorkspacePaths**](./src/methods/getAllWorkspacePaths.ts): Returns an array of all workspace directory paths, relative to the repo root, sorted: those of `getWorkspaces`.
- [**getAppBuildOptions**](./src/build/getAppBuildOptions.ts): Reads how an app is built from the `devkit` field of its package.json: `"devkit": { "build": { "bundleDependencies": true, "external": [...], "optionalImport": [...], "copy": [...] } }`, each key only where it is set. A workspace without the field gets the defaults. The field is not published: `getPackageJsonPublishedFields` leaves it out. Its `platform` key is the platform a lib declares, which `getLibPlatform` reads.
- [**getAppBuiltFiles**](./src/build/getAppBuiltFiles.ts): Every file that the build of an app writes to its dist folder, as paths in dist: the bundle (`<dirname>.cjs`), its source map, the file that the bin of the package points to (`<dirname>.mjs`), the package.json and README.md, and the files of the app's folder that are published as they are.
- [**getAppBundleExternals**](./src/build/getAppBundleExternals.ts): What the bundle of an app leaves out and what it takes in. Every workspace of the repo goes in, whatever the options, and wherever the app's package.json lists it: an app carries all of the repo that it uses in its one file.
- [**getAppBundleImportProblems**](./src/build/getAppBundleImportProblems.ts): Checks what the bundle of an app imports: everything it imports has to be there where the published package is installed. A workspace of the repo is not (it has to be in the bundle), and a package is only when the published package.json lists it as a dependency or peer dependency.
- [**getChangesetStatus**](./src/changeset/getChangesetStatus.ts): Tells, for every published workspace of the repo (a lib or an app that is not private), whether it has something unreleased and whether a changeset or a version bumped by hand accounts for it. Unreleased is what its build reads and that differs from the commit that last changed its version: the files of its src folder that are published (not tests, examples, benchmarks, temp and wip files), its README.md, tsconfig.json and tsup.config.mjs, the files its build settings publish as they are (`devkit.build.copy`), the fields of its package.json that reach the published one (`getPackageJsonPublishedFields`, the version apart) and its build settings (`devkit.build`, `getAppBuildOptions`). And of an app, of every lib it carries in its bundle, the src files and the dependencies. A lib carries no other lib: a change in a lib that other libs depend on reaches them through the range of their dependency. - `NEEDS A CHANGESET`: something unreleased, and no changeset names it. - `ok: changeset`: a changeset names it. - `ok: bumped by hand`: its version in package.json is not the committed one. - `DOUBLE BUMP`: bumped by hand and still named in a changeset that was written before the bump, so that `changeset version` would bump it once more.
- [**getDependencyName**](./src/deps/getDependencyName.ts): Returns the package name part of a module specifier.
- [**getEmptyWorkspaceFiles**](./src/workspace/getEmptyWorkspaceFiles.ts): The empty files (0 bytes) in the folders of the workspaces, as paths from the repo root, sorted. What is installed or built is left out: node_modules and dist.
- [**getExternalDependencyVersions**](./src/deps/getExternalDependencyVersions.ts): Maps every package the given modules import to a caret range of its installed version, ready to be put in the 'dependencies' of a package.json. Sorted by package name. If a package ships no types of its own and its `@types/` package is installed, that is included too.
- [**getFileImports**](./src/imports/getFileImports.ts): Reads a TypeScript file and parses its import statements.
- [**getImportedPackageNames**](./src/deps/getImportedPackageNames.ts): Lists the names of the packages that the given files import, sorted, using dependency-cruiser: every `import`, `import()`, `require()` and type import of a package, in the files and in the files they import by relative path. The modules of node are left out. A package is named whether it is installed or not. Unlike `createDependencyGraph` it also reads built files (a 'dist' directory, declaration files), so it tells what a published package has to list as its dependencies.
- [**getImportsRecursively**](./src/deps/getImportsRecursively.ts): Follows the imports of the given entry points through the repo and lists what is depended on along the way.
- [**getLibBuiltFiles**](./src/build/getLibBuiltFiles.ts): Every file that the build of a lib writes to its dist folder, as paths in dist: the package.json and README.md that are published, the code in lib/ (ESM only, with its declaration file), and the source map of the code, which holds the source it maps to. Everything in lib/ is published.
- [**getLibBundleExternals**](./src/build/getLibBundleExternals.ts): The packages that the bundle of a lib leaves out and imports, because they are installed beside it: its dependencies, among them the libs of the repo that it uses, its peer dependencies, and the dependencies of the root package.json. Not the `@types` packages and not type-fest, whose types the declaration file takes in.
- [**getLibDirnames**](./src/workspace/getLibDirnames.ts): The directory name of every workspace in the 'libs' folder of the repo, e.g. 'string' for libs/string. A folder in 'libs' without a package.json is not a workspace and is left out.
- [**getLibNodeTies**](./src/platform/getLibNodeTies.ts): Tells, for every lib of the repo, what ties it to node (see `NodeTie`). A lib that has no tie can be declared `neutral`: it runs anywhere, in a browser too. Nothing is run or built: it is read from the source. 1. `builtin`: a published source file of the lib imports a node built-in, also as a type. 2. `package`: such a file imports a package from which a built-in is reached, as a browser bundler resolves it (`createDependencyGraph` with `resolveFor: 'browser'`). 3. `typecheck` and `node-types`: the files do not typecheck without node's types. Only the libs that have no tie by 1 and 2, and none through the libs they import from, are typechecked. 4. `lib`: such a file imports from another lib that has a tie. A published lib is one bundle, so a lib is tied through every lib it imports from, whichever of its files it imports. An import that a browser bundler cannot resolve is not followed, and is no tie. It takes a few seconds for a whole repo, most of them to read the packages that the libs import.
- [**getLibPlatform**](./src/platform/getLibPlatform.ts): Reads the platform a lib declares in the `devkit` field of its package.json: `"devkit": { "platform": "neutral" }`. Undefined when it declares none. The field is not published: `getPackageJsonPublishedFields` leaves it out.
- [**getLibWorkspaces**](./src/workspace/getLibWorkspaces.ts): The workspaces in the 'libs' folder of the repo, sorted by path. A folder there without a package.json is not a workspace and is left out.
- [**getLibsExports**](./src/workspace/getLibsExports.ts): What each lib of the repo exports that is there when the code runs: its named exports, without the types and without a default export. By the lib's directory name ('string' for libs/string), each list sorted by name. TypeScript reads the exports from the source, so no lib is loaded and none of their code runs. Read once for each repo root.
- [**getLocalImportClosure**](./src/imports/getLocalImportClosure.ts): The files of the repo that the given files load when they run, however deep, the given files among them: what they import and re-export by a relative path, and of the workspaces of the repo by their package name and the `exports` of their package.json (`@bemoje/monorepo/getWorkspaces`). An import of types only is not followed (`import type`, or braces of `type` names alone), and neither is a package from outside the repo. As paths from the repo root, sorted. It reads the files, and nothing is resolved by TypeScript or a bundler, so it is quick: for when what a program reads has to be known every time it runs.
- [**getMissingDependencyCommands**](./src/deps/getMissingDependencyCommands.ts): The yarn commands that add to a workspace's package.json what its files import and it does not list: a package with the version that is installed, and a lib of the repo. A lib depends on the libs of the repo it imports, which are installed beside it (`workspace:^`); an app has them as devDependencies, because it bundles them. A type-only package (`@types/...`, type-fest) is a devDependency.
- [**getNamedExportTsDocSummary**](./src/tsdoc/getNamedExportTsDocSummary.ts): Gets the TSDoc summary of a named export: the text of the TSDoc comment right above its declaration, up to the first block tag (`@param`, `@example` etc.), in one line. Undefined when it has none.
- [**getPackageJsonPublishedFields**](./src/build/getPackageJsonPublishedFields.ts): The fields of a workspace's package.json that reach its published package.json, as they are in the workspace's package.json. A lib's published package.json is written from its name, version, description, sideEffects, keywords, dependencies, peerDependencies, peerDependenciesMeta and exports (of which the subpaths are published, not the files they name); an app's is the app's package.json without scripts, the settings of devkit (`devkit`), devDependencies, packageManager and publishConfig. A field that is not there is left out. It is the one definition that the builds (`createLibPublishedPackageJson`, `createAppPublishedPackageJson`) and the changeset status read.
- [**getPublishedDependencyRange**](./src/build/getPublishedDependencyRange.ts): The range of a dependency as the published package.json has it. A `workspace:` range stands for the version that the workspace of that name has now, as yarn publishes it: 'workspace:^' is '^1.2.3', 'workspace:~' is '~1.2.3', 'workspace:*' is '1.2.3', and 'workspace:^1.0.0' is '^1.0.0'. Any other range is published as it is.
- [**getPublishedVersion**](./src/npm/getPublishedVersion.ts): Asks npm which version of a package it has: its latest, or, given a version, that version when npm has it. Nothing when npm has no such package or version. npm runs as a child process that this one does not wait for, so several can be asked at once.
- [**getReachableModules**](./src/deps/getReachableModules.ts): Returns the given modules and every module they import, directly or through other modules, in the order they are discovered. Each module is returned once.
- [**getRepoRootDirpath**](./src/util/getRepoRootDirpath.ts): Get the root directory path of the monorepo: the closest directory, from the given one and up, whose package.json has 'workspaces' patterns.
- [**getRootPackageJson**](./src/methods/getRootPackageJson.ts): Reads the repository's root package.json file.
- [**getRootPackageJsonPath**](./src/methods/getRootPackageJsonPath.ts): Gets the absolute path to the repository's package.json file.
- [**getTopImports**](./src/imports/getTopImports.ts): The import statements of packages that the given imports hold most often, each counted once for every name it imports, most often first. Index files are left out, and a type import or a namespace import counts as the plain import of the same name.
- [**getTsconfigPaths**](./src/util/getTsconfigPaths.ts): Reads the 'compilerOptions.paths' of the tsconfig.paths.json file in the repo root. Returns an empty object if the file does not exist.
- [**getTypesPackageName**](./src/build/getTypesPackageName.ts): The name of the package in DefinitelyTyped that holds the types of a package: '@types/fs-extra' for 'fs-extra', '@types/scope__name' for '@scope/name'.
- [**getWorkspaceDependencies**](./src/deps/getWorkspaceDependencies.ts): Lists what the source files of a workspace depend on: node built-ins, packages and other workspaces. Test files are not counted.
- [**getWorkspaceDependencyClosure**](./src/workspace/getWorkspaceDependencyClosure.ts): The workspaces that a workspace depends on, however deep: the ones named in the given fields of its package.json, then the ones named in the same fields of theirs, and so on. In the order they are found, each once. The workspace itself is among them only when a cycle leads back to it.
- [**getWorkspaceDependencyProblems**](./src/deps/getWorkspaceDependencyProblems.ts): Compares what the files of a workspace import with what its package.json lists, and returns what does not add up. Returns undefined if there are no problems. A dependency is not reported as missing if the root package.json lists it, or if it is one of the 'paths' in the tsconfig.paths.json of the repo root.
- [**getWorkspaceDirpaths**](./src/util/getWorkspaceDirpaths.ts): Get all workspace directory paths by reading the workspace patterns from the root package.json. The paths are relative to the repo root.
- [**getWorkspaceDistDirpath**](./src/build/getWorkspaceDistDirpath.ts): The folder that holds the finished build of a workspace: `.dist/<relativePath>` in the repo root, such as `.dist/libs/string`. A build is made and checked in the workspace's own dist folder, and moved here when it passed.
- [**getWorkspaceEntryPoint**](./src/workspace/getWorkspaceEntryPoint.ts): The file that everything of a workspace is reached from, as a path from the repo root: src/main.ts for an app, src/index.ts for a lib or any other workspace.
- [**getWorkspaceExports**](./src/workspace/getWorkspaceExports.ts): Lists what the entry file (src/index.ts) of each given workspace exports, as TypeScript sees it: every name, through every `export * from` and `export { } from`, each with the file that declares it. No code is run. One TypeScript program is made for all the workspaces together, which takes a second or two for a whole repo. So give all the workspaces in one call. A workspace without a src/index.ts has no exports.
- [**getWorkspaceFiles**](./src/workspace/getWorkspaceFiles.ts): Lists the absolute paths of all TypeScript files in the 'src' directory of a workspace, sorted. This includes test files and other files with a semantic extname prefix. Filter with `isSourceFile` or `isTestFile`, or use `getWorkspaceSourceFiles` or `getWorkspaceTestFiles`.
- [**getWorkspaceModules**](./src/deps/getWorkspaceModules.ts): Returns the modules of the dependency graph that belong to the given workspace.
- [**getWorkspaceSelfImports**](./src/imports/getWorkspaceSelfImports.ts): Finds the imports in a workspace's files that import the workspace itself by its package name. Such imports should be relative instead. The suggested replacement points at the source file named after the first imported name, if there is one. Otherwise it points at the workspace's src/index file.
- [**getWorkspaceSourceFiles**](./src/workspace/getWorkspaceSourceFiles.ts): Lists the absolute paths of the source files of a workspace: the TypeScript files in its 'src' directory that have no semantic extname prefix. So no test files, example files, declaration files etc.
- [**getWorkspaceTestFiles**](./src/workspace/getWorkspaceTestFiles.ts): Lists the absolute paths of the test files (_.test._) in the 'src' directory of a workspace.
- [**getWorkspaces**](./src/workspace/getWorkspaces.ts): Reads every workspace matched by the 'workspaces' patterns of the root package.json. The repo root itself is not included.
- [**getWorkspacesForeachArgs**](./src/run/getWorkspacesForeachArgs.ts): The arguments for yarn that run a command in the selected workspaces, in topological order: `yarn workspaces foreach --all --topological --exclude <root> ...`. The root is never one of them.
- [**hasExtnamePrefix**](./src/util/hasExtnamePrefix.ts): Checks if a file path has any of the specified semantic extension prefixes (e.g., .test.ts).
- [**isSourceFile**](./src/util/isSourceFile.ts): Whether the file is a source file: located in a 'src' directory and without a semantic extname prefix. So not a test file, example file, declaration file etc.
- [**isTestFile**](./src/util/isTestFile.ts): Whether the file is a test file, e.g. 'foo.test.ts'.
- [**moveWorkspaceBuild**](./src/build/moveWorkspaceBuild.ts): Moves the dist folder of a workspace, where its build was made and checked, to the folder of its finished build in .dist (`getWorkspaceDistDirpath`), in place of what is there. Resolves with that folder. A move that fails because a file is open elsewhere is tried again, `attempts` times in all, `waitMs` apart.
- [**readChangesets**](./src/changeset/readChangesets.ts): The changesets in the .changeset folder of the repo, by the name of each package they name.
- [**readWorkspace**](./src/workspace/readWorkspace.ts): Reads the package.json of a workspace directory and returns the workspace as plain data.
- [**removeWorkspaceBuild**](./src/build/removeWorkspaceBuild.ts): Removes the finished build of a workspace from .dist (`getWorkspaceDistDirpath`), if there is one. A build does this before it starts: when it fails, the build of the version before is then not left there to be published. A removal that fails because a file is open elsewhere (on Windows: an editor, a virus scanner, the search indexer) is tried again by node, `attempts` times in all, `waitMs` apart.
- [**resolveModuleImportPath**](./src/util/resolveModuleImportPath.ts): Returns the resolved import path (relative from repo root)
- [**runChild**](./src/run/runChild.ts): Starts a child process and resolves when it has ended, with its exit code and what it wrote. It does not wait in this process, so other work goes on while it runs. Each argument reaches the child as it is, also on Windows, where a command such as npm is a .cmd file that only a shell can start (cross-spawn quotes each argument for that shell).
- [**runWorkspaceTasks**](./src/run/runWorkspaceTasks.ts): Runs a task for each workspace in this process, up to `concurrency` at a time, and resolves when all have ended, with what became of each, in the order of the workspaces. A task that fails never makes it reject.
- [**runYarn**](./src/run/runYarn.ts): Runs yarn with the given arguments, waits for it, and returns its exit code. Each argument reaches yarn as it is. When corepack started the yarn that runs this (COREPACK_ROOT is set), the JavaScript file of that yarn is run with this node. Otherwise the `yarn` on the PATH runs, through cross-spawn: on Windows it is a .cmd file, which only a shell can start, and cross-spawn quotes each argument for that shell.
- [**selectWorkspaces**](./src/workspace/selectWorkspaces.ts): The workspaces that the selectors name, each once, in the order of `workspaces`. A selector is a directory name (`string`), a path from the repo root (`libs/string`), a package name (`@bemoje/string`), or a glob over any of those (`'libs/*'`, `'@bemoje/st*'`, `'@bemoje/{string,array}'`). A comma separates selectors too, but not one inside a glob's braces: `string,array` is the same as `string array`.
- [**semverVersionBump**](./src/util/semverVersionBump.ts): Bumps the semantic versioning (SemVer) of a given version string or array based on the specified level. The function supports 'major', 'minor', and 'patch' levels.
- [**stripReadmeLinks**](./src/build/stripReadmeLinks.ts): The README of a lib as it is published: a bold link (`[**name**](./src/name.ts)`) becomes the bold name alone, because the files it links to are not in the published package.
- [**summarizeDependencies**](./src/deps/summarizeDependencies.ts): Lists the names of everything the given modules import directly, grouped by kind.
- [**toWorkspaceName**](./src/workspace/toWorkspaceName.ts): Lets a workspace be named by its directory name or its path from the repo root: 'string' and 'libs/string' become '@bemoje/string'. Anything else (a package name, a glob) is returned as it is.
- [**tsDocExtractAllComments**](./src/tsdoc/tsDocExtractAllComments.ts): Extracts every TSDoc block comment from source code: each one that opens and closes on lines of their own, and each one that has its text between the opening and the closing on one line.
- [**writeChangeset**](./src/changeset/writeChangeset.ts): Writes `.changeset/<prefix>-<time>.md`, a changeset that bumps every named package by the same step, with the summary as the text of its changelog entry. Returns its path from the repo root.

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
