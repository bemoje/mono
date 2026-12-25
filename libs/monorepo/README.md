# @bemoje/monorepo

What devkit and the configs of the root know of this monorepo in general: its workspaces, repo.config.ts and its tags, its files, the import graph, the package manager, the exports of its libs and how a run ended.

[![TypeScript](https://img.shields.io/badge/TypeScript-5-blue)](https://www.typescriptlang.org/) [![Module](https://img.shields.io/badge/Module-ESM-yellow)](https://nodejs.org/api/esm.html)

## Exports

<!-- EXPORTS_START generated, overwritten -->

- [**DELETED_FILE_HASH**](./src/DELETED_FILE_HASH.ts): What `hashOfFile` gives for a file that is not there.
- [**IsPlayground**](./src/IsPlayground.ts): Whether a workspace is the playground, tried out by hand: its package.json has the tag `playground` of repo.config.ts. The tags are read once, for every workspace asked.
- [**NOT_PUBLISHED_PREFIXES**](./src/NOT_PUBLISHED_PREFIXES.ts): The extname prefixes of the files in a lib's src that no build publishes: every one but that of a declaration, which is part of the types that are built.
- [**PACKAGE_MANAGERS**](./src/PACKAGE_MANAGERS.ts): Each package manager that devkit can start, by its name (`PackageManager`).
- [**RUN_FUNCTION_OF_PACKAGE_MANAGER**](./src/RUN_FUNCTION_OF_PACKAGE_MANAGER.ts): The function of `@bemoje/run` that starts each package manager, by its name: the one of a `ProgramCall`.
- [**RepoProvidedTag**](./src/RepoProvidedTag.ts): The tags that devkit provides, by what it knows of the repo, each with what it means: repo.config.ts does not write them, and names each as any tag (`getRepoTags`). Each is globs, made when the config is read from the files it is read from: `ignored` from the .gitignore of the root (so a tool says `'!ignored'`, and planning a task asks git nothing), the workspaces from the `workspaces` of the root package.json and the package.json of each. Whether git holds a file is no tag: it is a list of files (`listRepoFiles`).
- [**Workspace**](./src/Workspace.ts): A workspace of the monorepo: a folder with a package.json that has a name. Create one with `Workspace.read(dirpath)`, or `new Workspace({ path, root, packageJson })`: neither needs another workspace. A member uses only the workspace's own folder and package.json, and the repo root for paths. What needs other workspaces or a heavy tool stays a function (`getWorkspaces`, `getWorkspaceExports`...). Getters read no file; methods read the disk at each call and cache nothing. Every path it gives is a path from the repo root, with forward slashes: `root` is its one absolute path, and `absolute(path)` makes one absolute. This file and what it imports must not import typescript or dependency-cruiser: the eslint and vitest configs load this lib on every run.
- [**checkEachIsLibOrApp**](./src/checkEachIsLibOrApp.ts): Checks, before anything is done, that each of the workspaces is a lib or an app: only those are built and published.
- [**createDependencyGraph**](./src/createDependencyGraph.ts): Analyzes which files import what, using dependency-cruiser, and returns it as a graph of plain data. Imports are resolved the same way the repo's TypeScript code is: with the 'paths' of the tsconfig.json in the repo root and the 'exports' of package.json files. Files with a semantic extname prefix are left out (`getExcludedPrefixes`): declarations always, example, benchmark and temp files unless `includeExamples` is set, test files unless `includeTests` is set and config files unless `includeConfigs` is; `includeEveryPrefix` leaves out none of them. Packages in node_modules are not followed, unless `followPackages` is set. The string of a `tsImport('<specifier>')` call is an import too. Analyzing a whole repo takes around a second, so create the graph once and pass it to the functions that read from it.
- [**createLibIndexFiles**](./src/createLibIndexFiles.ts): Computes the barrel file of a lib (src/index.ts), its test (src/tests/index.test.ts), and the `exports` of its package.json, from the files of its src folder. Nothing is written. The exports of a lib are the files directly in src/ and directly in src/types/, and nothing else: what is in any other folder of src/ is internal to the lib. Each such file exports one name, the name of the file: a value (function, class, const, enum) in src/, a type (interface, type alias) in src/types/. A default export is a problem. Left out are index.ts itself, and the files that no build publishes, with a semantic extname prefix (`.test.`, `.example.`, `.temp.` etc.). A file in any other folder of src/ is internal, and follows the rule of one name too: it exports its own name and nothing else (a type or a function, and no default export), or nothing at all, as a file that is only run does. A name beside its own is a problem. The index re-exports each file by its own name, and nothing else of it, so that no other name of a file can get out of the lib: `export { foo } from './foo'`, or `export type { Foo } from './types/Foo'` for a name the file exports as a type only. That kind is what the file exports, and not its folder, so that the index of a lib with a misplaced file still loads. A file that breaks the rule is a problem; it is still in the index when it exports its own name, and is not when it does not, as there is nothing to name. Every file is in the `exports`. So is each side-effect entry (`getLibSideEffectEntries`), by the name of its file: a file in a folder of src/ other than types/ that exports nothing, as it is loaded for what it does. Anything else is a problem.
- [**createSideEffectEntryPlugin**](./src/createSideEffectEntryPlugin.ts): The esbuild plugin of the build of a lib: a side-effect entry (`getLibSideEffectEntries`, an entry of the build beside the index) imports what it imports of the lib from the built index, `./index.js`, and does not bundle it, so that the lib's code and state load once, also where the index is imported too. Such an entry imports nothing of the lib but its exports, the files of src/ and src/types/: any other file of src/ is an error. The root tsup.config.ts imports this file by its path, and its bundler bundles it: it imports no package of the repo, which node cannot load from TypeScript.
- [**createTestWorkspace**](./src/createTestWorkspace.ts): Creates a workspace in the repo root '/repo' for tests, without touching the file system.
- [**describeFailedRun**](./src/describeFailedRun.ts): How a run that failed ended, as words after its command: `failed with exit code 2`, `was stopped`.
- [**exitCodeOfRun**](./src/exitCodeOfRun.ts): The exit code that a run passes on to this process: 0 unless it failed, then its own, or 1 when it has none.
- [**findImportedWorkspace**](./src/findImportedWorkspace.ts): The workspace that an import of a package loads: the one with the package name of the specifier, which can go on with a subpath. A package name alone is such a specifier too: a dependency of a package.json.
- [**findWorkspace**](./src/findWorkspace.ts): Finds a workspace by its package name, its directory name or its path, relative to the repo root or absolute. For the workspace that a file is in, see `findWorkspaceContaining`; for the one that an import names, `findImportedWorkspace`.
- [**findWorkspaceContaining**](./src/findWorkspaceContaining.ts): The workspace that a file or folder is in, its own folder included. When one workspace is nested in another, the innermost one: the one with the longest path.
- [**getAppBundleExternals**](./src/getAppBundleExternals.ts): What the bundle of an app leaves out and what it takes in. Every workspace of the repo goes in, whatever the options, and wherever the app's package.json lists it: an app carries all of the repo that it uses in its one file. It never throws: a name in `external` that is a workspace of the repo, or not a dependency of the app, is left out, as if it were not there, and is a problem that names the workspace and the name.
- [**getConfigProblems**](./src/getConfigProblems.ts): Every problem in the config that devkit reads, which its commands leave out with a warning: what the commands read when a run starts (`loadRepoGlobs`: the ignore files, the `@reads` lines of the tests), what TypeScript cannot check of the tags (`tagProblems`: a cycle, a tag that says nothing), a name of repo.config.ts that a file which cannot import it writes otherwise (`getCopiedNameProblems`), the workspaces as the root package.json lists them (`getWorkspaceProblems`), the `devkit` field of every workspace (`Workspace.devkitSettings`), and the externals of every app (`getAppBundleExternals`).
- [**getCopiedNameProblems**](./src/getCopiedNameProblems.ts): Where a file that cannot import repo.config.ts writes a name of it otherwise (README, Config), each a problem that names the file, the key, what it writes and what repo.config.ts says. `platform-check` fails on them. The files: - package.json: its `workspaces` are the folders of `kinds`; - tsconfig.json: it extends tsconfig.paths.json, keeps its build info in the cache, and leaves out the builds; - tsconfig.paths.json: the path of each lib is its entry file; - the tsconfig.json of each workspace: it extends that of the root; - .gitignore: it leaves out the builds, the cache and the installed packages (the tag `ignored`); - yarn.config.cjs: it loads yarn.config.ts, the rules of yarn constraints.
- [**getDependencyGraphFull**](./src/getDependencyGraphFull.ts): What every file of the repo imports, tests and config files included: `createDependencyGraph` from the src folder of every workspace and each config file of code (`eslint.config.ts`) that git holds or does not ignore.
- [**getDependencyName**](./src/getDependencyName.ts): Returns the package name part of a module specifier.
- [**getImportDependencyGraph**](./src/getImportDependencyGraph.ts): What each file imports of the repo, as paths from the root: its local and workspace imports, not the imports of types only unless `includeTypeOnly` is set.
- [**getImportDependentsGraph**](./src/getImportDependentsGraph.ts): The files that import each file directly: the imports of `getImportDependencyGraph`, turned around.
- [**getImportDependentsGraphRecursive**](./src/getImportDependentsGraphRecursive.ts): The files that import each file, directly or through other files.
- [**getImportedPackageNames**](./src/getImportedPackageNames.ts): Lists the names of the packages that the given files import, sorted, using dependency-cruiser: every `import`, `import()`, `require()` and type import of a package, in the files and in the files they import by relative path. The modules of node are left out. A package is named whether it is installed or not. Unlike `createDependencyGraph` it also reads built files (a 'dist' directory, declaration files), so it tells what a published package has to list as its dependencies.
- [**getImportsRecursively**](./src/getImportsRecursively.ts): Follows the imports of the given entry points through the repo and lists what is depended on along the way.
- [**getLibSideEffectEntries**](./src/getLibSideEffectEntries.ts): The modules of a lib that are imported for what they do when they load, as the `sideEffects` of its package.json names their files: `"sideEffects": ["./src/internal/enable.ts"]`. Each is a subpath of the lib by the name of its file (`<lib>/enable`), which `dk cleanup` writes, and is built into a file of its own that takes the lib from the built index, so the lib loads once. A lib whose `sideEffects` is `false` has none.
- [**getLibWorkspaces**](./src/getLibWorkspaces.ts): The workspaces in the 'libs' folder of the repo, sorted by path. A folder there without a package.json is not a workspace and is left out.
- [**getLibsExports**](./src/getLibsExports.ts): What each lib of the repo exports that is there when the code runs: its named exports, without the types and without a default export. By the lib's directory name ('string' for libs/string), each list sorted by name. TypeScript reads the exports from the source, so no lib is loaded and none of their code runs. Read once for each repo root.
- [**getLocalImportClosure**](./src/getLocalImportClosure.ts): The files of the repo that the given files load when they run, however deep, the given files among them: what they import and re-export by a relative path, and of the workspaces of the repo (`getWorkspaces`) by their package name and the `exports` of their package.json: `import`, `export ... from`, `import()` and `require()` (`getFileImports`). A statement with the `type` keyword is not followed (`import type`, `export type`), as it is left out when the code runs, and neither is a package from outside the repo. Braces of `type` names alone are followed: with `verbatimModuleSyntax` the module still runs. As paths from the repo root, sorted. It parses each file by itself, and nothing is resolved by TypeScript or a bundler, so it is quick: for when what a program reads has to be known every time it runs.
- [**getPackageManager**](./src/getPackageManager.ts): The package manager of the repo that a folder is in (`PackageManager`), as `findPackageManagerOfFolder` of `@bemoje/run` finds it: by the `packageManager` field, then the lock file, else npm.
- [**getPublishedVersion**](./src/getPublishedVersion.ts): Asks npm which version of a package it has: its latest, or, given a version, that version when npm has it. Nothing when npm has no such package or version. This process does not wait for npm, so several can be asked at once.
- [**getReachableModules**](./src/getReachableModules.ts): Returns the given modules and every module they import, directly or through other modules, in the order they are discovered. Each module is returned once.
- [**getRepoFileProblems**](./src/getRepoFileProblems.ts): What is wrong with the files of a repo by its tags, each a problem (`ConfigProblem`) that `platform-check` fails on: - a file that git holds and that has the tag `temp`: a temp file can be deleted at any time, and is never in git; - a file that git holds and that no tag of repo.config.ts takes (those devkit provides explain nothing): every file of the repo is to be explained by a tag; - a file that a tag names by its path (no wildcard, no placeholder) and that is not there, unless .gitignore leaves it out, as the file of one machine (`.claude/settings.local.json`); - a glob of a place (with a wildcard or a placeholder, and no `**` folder in front, which is of a name anywhere) that takes no file git holds or does not ignore: the place was moved or is gone. The files git holds are tagged here (`listRepoFiles`, `indexTags`).
- [**getRepoRootDirpath**](./src/getRepoRootDirpath.ts): Get the root directory path of the monorepo: the closest directory, from the given one and up, whose package.json has 'workspaces' patterns.
- [**getRepoTags**](./src/getRepoTags.ts): The tags of a repo, from its repo.config.ts (`RepoConfig`) and what devkit knows of the repo, as `@bemoje/tags` asks them. In a glob of a tag, `<workspace>` is made the folders of the workspaces (the `workspaces` of the root package.json, `getWorkspaces`), and `<lib>` and `<app>` (a placeholder for each of `kinds`) those of that kind, as one glob: `{libs/a,libs/b}/src/**`. A `<` and a `>` are in no file name on Windows, so a placeholder is never a real path. A placeholder that is not known is a problem, and the glob is left out. The tags devkit provides (`RepoProvidedTag`) are added: `ignored` the globs of the .gitignore of the root (`readIgnoreFileGlobs`), `workspace`, `lib`, `app`, `private` and `published` the folders of the workspaces as globs (escaped), and `root` every file that is in no workspace. Nothing here throws for what the config says.
- [**getRootPackageJson**](./src/getRootPackageJson.ts): Reads the repository's root package.json file.
- [**getTypesPackageName**](./src/getTypesPackageName.ts): The name of the package in DefinitelyTyped that holds the types of a package: '@types/fs-extra' for 'fs-extra', '@types/scope__name' for '@scope/name'.
- [**getUnusedExports**](./src/getUnusedExports.ts): The exports of libs, and the files of libs and apps, that nothing uses (`findUnusedExports`), read from the repo: the import graph with tests, examples and config files (and the folders of the entries that knip.config.ts declares) and an edge to each file that a file loads by `new URL('<path>', import.meta.url)` (a worker), and the files of each lib as `createLibIndexFiles` knows them. Used without being imported: the entry of an app, a side-effect entry of a lib (`getLibSideEffectEntries`, no export), the entries that knip.config.ts declares for the workspace, and a file that a package.json or a script names by its path. Every workspace gives an entry, also one with nothing to show.
- [**getUnusedExportsWorkspaces**](./src/getUnusedExportsWorkspaces.ts): The workspaces that `getUnusedExports` reports on: every lib and every app but the playground (`playground` of repo.config.ts).
- [**getWorkspaceDependencyClosure**](./src/getWorkspaceDependencyClosure.ts): The workspaces that a workspace depends on, however deep: the ones named in the given fields of its package.json, then the ones named in the same fields of theirs, and so on. In the order they are found, each once. The workspace itself is among them only when a cycle leads back to it.
- [**getWorkspaceDirpaths**](./src/getWorkspaceDirpaths.ts): Where the workspaces of the repo are: the folders that the 'workspaces' patterns of the root package.json match and that have a package.json, as paths from the repo root, sorted. `getWorkspaces` reads each of them. The repo root is the repo, not one of its workspaces: what a pattern matches of it is left out, and `getWorkspaceProblems` names that pattern (yarn makes the root a workspace by itself, so it changes nothing for yarn).
- [**getWorkspaceModules**](./src/getWorkspaceModules.ts): Returns the modules of the dependency graph that belong to the given workspace.
- [**getWorkspaceProblems**](./src/getWorkspaceProblems.ts): The problems of the workspaces as the root package.json lists them, which the commands leave out and go on: each 'workspaces' pattern that names the repo root, which `getWorkspaceDirpaths` leaves out, and each folder whose package.json has no name, which `getWorkspaces` leaves out (`Workspace.read`). It never throws for what the files say, and is empty when there are none. `platform-check` names each of them.
- [**getWorkspaceSrcDirpaths**](./src/getWorkspaceSrcDirpaths.ts): The src folders of the given workspaces (`Workspace.srcDir`), those that are there: where a dependency graph of the workspaces starts (`createDependencyGraph`).
- [**getWorkspaces**](./src/getWorkspaces.ts): Reads every workspace matched by the 'workspaces' patterns of the root package.json (`getWorkspaceDirpaths`), sorted by path. The repo root is not one of them (a pattern that names it is left out), and neither is a folder whose package.json has no name (`Workspace.read`): `getWorkspaceProblems` names both. Read once for each repo root, and shared: nobody changes the list or its workspaces.
- [**hasExtnamePrefix**](./src/hasExtnamePrefix.ts): Checks if a file path has any of the given extname prefixes (`x.test.ts`), by default any of `extnamePrefixes` of repo.config.ts.
- [**hashOfFile**](./src/hashOfFile.ts): The hash of the content of a file as it is on disk, with line ends as LF so that a checkout does not change it, or `DELETED_FILE_HASH` when no file is there (nothing, or a folder).
- [**isTestFile**](./src/isTestFile.ts): Whether the file is a test file: 'foo.test.ts' or 'foo.spec.ts' (`extnamePrefixes.tests` of repo.config.ts).
- [**isTypesPackageName**](./src/isTypesPackageName.ts): Whether a package is one of DefinitelyTyped, which holds only the types of another package ('@types/fs-extra'): in the scope that `getTypesPackageName` names its packages in, the one place that knows that naming.
- [**listLibImports**](./src/listLibImports.ts): An import statement for each export of every lib, by its package name, in the order of the libs.
- [**listRepoFiles**](./src/listRepoFiles.ts): The files of a repo as git sees them, as paths from the root, sorted: those it holds and those it does not hold yet and does not ignore (`git ls-files --cached --others --exclude-standard`), each that is there on disk. A file that git holds and .gitignore names is among them; one only on disk that git ignores is not. Empty outside a git repository. What the tags of a repo are asked of when every file is needed (`dk report details`, `platform-check`).
- [**loadRepoGlobs**](./src/loadRepoGlobs.ts): Makes the globs of the commands of the repo from what it says, once for its root: what `repoGlobsOf` gives after. Git is not asked, unless a query has no globs.
- [**loadRepoIndex**](./src/loadRepoIndex.ts): The files of the repo as git sees them, each tagged with the tags of the repo (`getRepoTags`, `indexTags`), once for its root: what `dk report details`, `tags` and `files` ask.
- [**repoGlobsOf**](./src/repoGlobsOf.ts): The globs of the commands of the repo, made when the run started (`loadRepoGlobs`).
- [**runConstraints**](./src/runConstraints.ts): Checks the rules of the repo over its package.json files (`yarn constraints`), by the package manager of the repo (`getPackageManager`), started by its function of `@bemoje/run` with the options given.
- [**runInstall**](./src/runInstall.ts): Installs what the package.json files of the repo ask for, by the package manager of the repo (`getPackageManager`), in the folder it runs in (`cwd`), started by its function of `@bemoje/run` with the options given.
- [**runProgramCallOnTerminal**](./src/runProgramCallOnTerminal.ts): Runs a command of a package manager on the terminal of this process, and gives how it ended, failed or not.
- [**runWorkspaceTasks**](./src/runWorkspaceTasks.ts): Runs a task for each workspace in this process, up to `concurrency` at a time, and resolves when all have ended, with what became of each, in the order of the workspaces. With `dependenciesFirst` the dependencies are followed through the whole repo (`getWorkspaces`), so a task also waits for a given workspace that it depends on through one that is not given. A task that fails never makes it reject.
- [**selectWorkspaces**](./src/selectWorkspaces.ts): The workspaces that the selectors name, each once, in the order of `getWorkspaces`. A selector is a directory name (`string`), a path from the repo root (`libs/string`), a package name (`@bemoje/string`), or a glob over any of those (`'libs/*'`, `'@bemoje/st*'`, `'@bemoje/{string,array}'`). A comma separates selectors too, but not one inside a glob's braces: `string,array` is the same as `string array`.
- [**splitNodeModulesPath**](./src/splitNodeModulesPath.ts): Cuts the path of a file of an installed package at its last node_modules folder: what comes before that folder, the folder the package is installed for ('' or ending in a slash), and the path of the file in it, which starts with the package's name ('upath/dist/index.js'). Undefined for a path that is in no node_modules folder.
- [**summarizeDependencies**](./src/summarizeDependencies.ts): Lists the names of everything the given modules import directly, grouped by kind.

<!-- EXPORTS_END -->

## Usage

Everything is a plain function that takes and returns plain data. Nothing has to be instantiated first, and each function reads only what it needs.

### Workspaces

```ts
import { findWorkspace, getWorkspaces } from '@bemoje/monorepo'

// Every workspace matched by the 'workspaces' patterns of the root package.json
const workspaces = getWorkspaces()
console.log(workspaces.map((ws) => ws.name))

// A single workspace, by package name, directory name or path
const ws = findWorkspace('string')
if (ws) {
  console.log(ws.name) // '@bemoje/string'
  console.log(ws.path) // 'libs/string'
  console.log(ws.packageJson.dependencies)
}
```

### Dependencies

Which files import what is analyzed by [dependency-cruiser](https://github.com/sverweij/dependency-cruiser). `createDependencyGraph` runs it with the repo's tsconfig paths and returns the result as plain data. Analyzing a whole repo takes around a second, so create the graph once and pass it to the functions that read from it.

```ts
import {
  createDependencyGraph,
  getImportsRecursively,
  getWorkspaceModules,
  summarizeDependencies,
} from '@bemoje/monorepo'

const graph = await createDependencyGraph()

for (const ws of graph.workspaces) {
  // { builtin: ['fs'], external: ['upath'], typeOnly: [], internal: ['@bemoje/path'] }
  console.log(ws.name, summarizeDependencies(getWorkspaceModules(ws, graph)))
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
