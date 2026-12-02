# @bemoje/monorepo

## 4.0.0

### Major Changes

- 5ff342d: The package is an ES module only. The CommonJS build is gone: there is no `lib/index.cjs`, `lib/index.cjs.map` or `lib/index.d.cts` any more, and the `module` field is gone, since `main` now points to the ES module, `lib/index.js`. The package holds `lib/index.js`, its declaration file `lib/index.d.ts` and its source map `lib/index.js.map`.

  - `import` works as before, of the package and of a subpath (`@bemoje/<name>/<function>`).
  - `require()` still works on node 22.12 and later, where node loads an ES module with `require()`. On an older node, `require()` of the package fails: use `import()` there.
  - TypeScript finds the types under `"module": "nodenext"` and `"moduleResolution": "bundler"`. Under `nodenext`, a CommonJS file gets them with TypeScript 5.8 and later, the first to know that `require()` loads an ES module.
  - The package.json declares `"engines": { "node": ">=24" }`, the versions of node it is built and tested with.

- e6ca1bd: The package exports its subpaths by name, and a bundler can now leave out what a program does not use.

  - `exports` names the package itself and one subpath for each file of the lib (`@bemoje/<name>/<function>`), where it had `./*`, which took any subpath. A subpath that names no file of the lib no longer resolves: import from the package itself, or from the subpath of the file. An editor now suggests the subpaths.
  - Every subpath is still the whole package, which is built into one file. What a program gets of it is up to its bundler, and that works now: the built file no longer sets the name of each function and class with a call, which no bundler could remove. A program that imported one function got about 90% of the lib, with esbuild and with rollup. Now it gets that function and what it uses: a few percent of a lib of plain functions (`@bemoje/array`, `@bemoje/iter`, `@bemoje/object`, `@bemoje/string`). A lib that sets up its classes when it loads (`@bemoje/cli`, `@bemoje/decorators`, `@bemoje/map`, `@bemoje/terminal`) is still kept nearly whole.

- 5ff342d: The build of a lib is an ES module only:

  - `getLibBuiltFiles()` lists `package.json`, `README.md`, `lib/index.js`, `lib/index.d.ts` and `lib/index.js.map`. It no longer lists `lib/index.cjs`, `lib/index.d.cts` and `lib/index.cjs.map`.
  - `createLibPublishedPackageJson` writes `exports` for `.` and `./*` with the conditions `types` and `default`, where it had `import` and `require`, so that `require()` on node 22.12 and later reaches the ES module. `main` is `./lib/index.js`, the `module` field is gone, and `engines.node` is the node range of the root package.json's `engines`, when it has one.
  - `getChangesetStatus` counts `engines` among the fields of the root package.json that every build reads.

- 6697319: `PackageJson` is the type of type-fest now: every field that npm, node, TypeScript and yarn know, in each form they allow, and any other key as JSON. In `@bemoje/monorepo` it is the type of `Workspace.packageJson`.

  The type it replaces had 28 fields, some of them narrower than a package.json allows. What differs for code that reads one:

  - `workspaces` is the list of patterns or the object `{ packages, nohoist }`. It was the list only.
  - `repository`, `author` and `bugs` are a string or an object, and `funding` can also be a list of those. Each was one of the two.
  - The values of `dependencies`, `devDependencies`, `peerDependencies` and `scripts` are `string | undefined`.
  - A key that is not a known field is JSON (`JsonValue | undefined`), where it was a compile error.
  - New among the known fields: `exports`, `files`, `sideEffects`, `publishConfig`, `peerDependenciesMeta`, `optionalDependencies` and the rest.

### Minor Changes

- 7f1d2ce: The other `@bemoje` packages that this one uses are now its dependencies, installed beside it, where it carried a copy of each of them in its own files. A class or function of one of them is then one and the same wherever several `@bemoje` packages are installed together, and a fix in one of them reaches this package without a new release of it. What the package exports is unchanged.
- e6ca1bd: The package.json that a lib is published with exports the subpaths that the lib's own package.json exports.

  - `@bemoje/monorepo`: `createLibPublishedPackageJson` writes `exports` for the package itself and for each subpath in the `exports` of the lib's package.json, all to the one built file, where it wrote `.` and `./*`. A lib that declares no `exports` gets the package itself only. `getPackageJsonPublishedFields` gives `exports` among the fields of a lib, so `getChangesetStatus` counts a change of it as unreleased.
  - `@bemoje/devkit`: `build-lib` writes that package.json, and `changeset status` counts a change in a lib's `exports`. `build-lib` also fails when the built file sets the names of its functions and classes with `__name(...)` calls, which stop a bundler from leaving out what a program does not use. tsup writes them when `emitDecoratorMetadata` is on in the tsconfig, which the tsconfig of this repo no longer has.

- 84bfbf6: `findWorkspacePackageName` finds a workspace the way `findWorkspace` does: by its package name, its directory name, or its path from the repo root (`libs/string`). It no longer guesses the name from a scope.
- 4b656ca: New: `getImportedPackageNames(filepaths, baseDir?)` lists the names of the packages that the given files import, read with dependency-cruiser: every `import`, `import()`, `require()` and type import, in the files and in the files they import by relative path. The modules of node are left out, and a package is named whether it is installed or not.

  Unlike `createDependencyGraph` it also reads built files (a `dist` directory, declaration files), so it tells what a published package has to list as its dependencies.

- 0219a3a: New: `getWorkspaceExports(workspaces, root?)` lists what the entry file (src/index.ts) of each workspace exports, as TypeScript sees it: every name, through every `export * from` and `export { } from`, with its kind (function, class, enum, variable, namespace, interface or type), whether it is only a type, and the file that declares it. No code is run.
- 3a316cb: A lib can declare the platform it runs on, and what ties a lib to node can be read from its source.

  - `getLibPlatform(workspace)` reads `"devkit": { "platform": "node" | "neutral" }` from a workspace's package.json: the value (type `LibPlatform`), or undefined when there is none. Any other value throws.
  - `getLibNodeTies()` returns, for every lib of the repo, the reasons that tie it to node (type `NodeTie`): a node built-in imported by its source, a package from which a built-in is reached, source that does not typecheck without node's types, and an import from another lib that is tied. A lib with no reason runs anywhere.
  - `createDependencyGraph` has two new options: `followPackages` also follows imports into the packages in node_modules, and `resolveFor: 'browser'` resolves them as a browser bundler does. Without them it returns what it did.
  - `getAppBuildOptions` accepts the `platform` key in the `devkit` field, where it refused every key but `build`.

- e86fa8e: New functions for the tooling of a monorepo:

  - Builds: `createLibPublishedPackageJson`, `createAppPublishedPackageJson`, `getLibBundleExternals`, `getAppBundleExternals`, `getAppBundleImportProblems`, `getLibBuiltFiles`, `getAppBuiltFiles`, `getPublishedDependencyRange`, `getTypesPackageName`, `stripReadmeLinks`, `createBuildRecord` and `getPackageJsonPublishedFields`.
  - Workspaces: `getLibWorkspaces`, `getLibDirnames`, `getLibsExports`, `getWorkspaceDependencyClosure`, `findWorkspaceDependencyCycle`, `getWorkspaceEntryPoint`, `toWorkspaceName`, `createLibIndexFiles` and `getEmptyWorkspaceFiles`.
  - Running yarn and asking npm: `runYarn`, `getWorkspacesForeachArgs` and `getPublishedVersion`, which asks npm without waiting in this process.
  - Imports, dependencies and docs: `getTopImports`, `getMissingDependencyCommands`, `tsDocExtractAllComments`, `getNamedExportTsDocSummary`, `checkLibsTsDoc` and `getLocalImportClosure`.
  - Changesets: `getChangesetStatus`, `readChangesets` and `writeChangeset`.

- 13fb567: New functions to run the tooling of a monorepo in one process:

  - `selectWorkspaces`: the workspaces that directory names, paths from the repo root, package names or globs over any of them select, as words or comma-separated. A selector that matches nothing is an error.
  - `runWorkspaceTasks`: runs a task for each workspace, up to a number at a time, if asked each after the workspaces it depends on and nothing new after a failure, and tells what became of each.
  - `runChild`: starts a child process without waiting in this process, captures its output line by line or leaves it to the terminal, and gives its exit code.
  - `findPackageBin`: the bin file of an installed package, to run with node.
  - `getAppBuildOptions`: how an app is built, read and checked from the `devkit.build` field of its package.json. The published package.json of an app leaves that field out.

- 0cc7c90: The finished build of a workspace is in `.dist/<path of the workspace>` in the repo root:

  - New: `getWorkspaceDistDirpath(rootDirpath, workspace)` gives that folder, such as `.dist/libs/string`.
  - New: `moveWorkspaceBuild(rootDirpath, workspace, { attempts, waitMs })` moves the workspace's `dist` folder there, in place of what is there, and tries again when a file in it is open in another program (EPERM, EBUSY, ENOTEMPTY, EACCES).
  - New: `removeWorkspaceBuild(rootDirpath, workspace, { attempts, waitMs })` removes the finished build of a workspace from `.dist`, if there is one, and has node try again while a file in it is open in another program.
  - `createBuildRecord` takes the workspace instead of its folder, and looks at the build in `.dist`: that is where it reads and writes the commit the build was made at.

### Patch Changes

- 6804cf8: It imports single files of the libs of this repo that it uses, not their index. Nothing changes in how it is used.
- 0219a3a: `createDependencyGraph` and `getImportedPackageNames` throw when dependency-cruiser cannot read TypeScript files, which is when the `typescript` package is not installed where dependency-cruiser is. They returned a result without any dependency in it, as if the files imported nothing.
- 7f1d2ce: `getImportedPackageNames` no longer follows an import into a package that `node_modules` links to a folder outside it, as yarn installs a workspace: it named the packages that the linked package imports as if the given files imported them.
- e7256b4: Fixes to how the repo root and its workspaces are found:

  - `getRepoRootDirpath()`: called without an argument, it looks from the current working directory as it is at that call. It kept the answer of its first call, also after the working directory had changed.
  - `getRepoRootDirpath`, `getWorkspaces`, `getWorkspaceDirpaths` and `getAllWorkspacePaths` take the object form of `workspaces` in the root package.json (`{ "packages": [...] }`). They threw a TypeError on it.
  - `getWorkspaceDirpaths`, `getAllWorkspacePaths`, `getAllWorkspacePackageJsons` and what is built on them (`getAllWorkspacePackageNames`, `findWorkspacePackageName`) match the patterns from the repo root. They matched from the current working directory, so from a directory inside the repo they found nothing.
  - The error of `getRepoRootDirpath` when there is no repo now reads `No package.json with "workspaces" in <directory> or in a directory above it.`

- e86fa8e: - `findWorkspace` finds a workspace by a path with a trailing slash or a leading `./` (`libs/string/`, `.\libs\string\`).
  - `getAllWorkspacePaths`, `getAllWorkspacePackageJsons` and `getAllWorkspacePackageNames` read the workspaces as `getWorkspaces` does: a folder that matches the patterns but has no package.json is not a workspace (`getAllWorkspacePackageJsons` threw on one), and the paths are sorted.
- e86fa8e: The list of exports in the README is whole: a summary with a parenthesis or an `@` in it is no longer cut short, and each export is described from its own file.
- 17282fc: Rebuilt with the current versions of the libraries that are bundled into it.
- Updated dependencies [97386f2]
- Updated dependencies [4efdf62]
- Updated dependencies [6804cf8]
- Updated dependencies [7f1d2ce]
- Updated dependencies [5ff342d]
- Updated dependencies [e6ca1bd]
- Updated dependencies [84bfbf6]
- Updated dependencies [6697319]
- Updated dependencies [4e5e55c]
- Updated dependencies [e86fa8e]
- Updated dependencies [84bfbf6]
- Updated dependencies [17282fc]
- Updated dependencies [3a316cb]
- Updated dependencies [17282fc]
  - @bemoje/tscode@3.0.0
  - @bemoje/path@3.0.0
  - @bemoje/queue@3.0.0
  - @bemoje/types@3.0.0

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
