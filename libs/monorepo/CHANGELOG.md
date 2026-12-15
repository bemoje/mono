# @bemoje/monorepo

## 6.0.0

### Major Changes

- 4a77483: `createLibIndexFiles` returns a problem for a default export in a file directly in `src/` or `src/types/`, also when it is of the name of the file and beside the named export. It also returns one for a file of any other folder of `src/` that exports more than its own name (a type or helper beside it, a default export, `export *`); an internal file exports its own name, or nothing. A file of a lib exports one name, the name of the file. The task `index-ts` of devkit reads every file of `src/` for it, and fails a repo whose internal files do not follow it.
- 8b9c2b7: `checkLibsTsDoc` is now `getLibsExportsTsDoc`, which returns the exports with their summaries and checks nothing: `notDocumented`, `notInDedicatedFile`, its ignore comment, `LibExportTsDoc.hasOwnFile` and the type `LibsTsDocCheck` are gone. ESLint checks the TSDoc now.
- 56dcf2a: `getWorkspaceSelfImports`, the type `WorkspaceSelfImport` and the fields `specifierStart` and `specifierEnd` of `FileImport` are gone: ESLint reports a self-import (`bemoje/no-self-imports` of `@bemoje/eslint`). `getMissingDependencyCommands` no longer adds a workspace to itself when it imports itself by its name.

### Minor Changes

- 1faa68e: repo.config.ts: `tools.typescript.checker` is `tsc` (the default) or `vue-tsc`, which typechecks `.vue` files too.

### Patch Changes

- c74c721: Internal files export by name and not as a default export. No API changed: the index and the `exports` are as they were.
- Updated dependencies [0857881]
- Updated dependencies [c74c721]
- Updated dependencies [52a3307]
- Updated dependencies [46039c1]
  - @bemoje/tags@0.1.2
  - @bemoje/run@0.2.2
  - @bemoje/path@3.1.0
  - @bemoje/queue@4.0.2
  - @bemoje/types@4.0.1

## 5.0.4

### Patch Changes

- e02daab: The source is formatted anew, by the new ESLint config: arrow functions have a body in braces. Nothing changes in what the package does.
- Updated dependencies [e02daab]
  - @bemoje/queue@4.0.1
  - @bemoje/run@0.2.1
  - @bemoje/tags@0.1.1

## 5.0.3

### Patch Changes

- 514b6b6: es-toolkit's functions are imported each by its own path, not from the package root, which loads all of it: bfind starts about 35 ms sooner.

## 5.0.2

### Patch Changes

- Updated dependencies [9ea5191]
- Updated dependencies [291db1a]
  - @bemoje/run@0.2.0

## 5.0.1

### Patch Changes

- 84bdb1b: The TSDoc of `RepoConfig`'s `coverage` names devkit's `coverage` task.
- Updated dependencies [bd2d0df]
  - @bemoje/run@0.1.1

## 5.0.0

### Major Changes

- c8a2b61: Reading config never ends a command. An older published devkit is the backup for when the repo's own is broken, so it has to work in a repo whose config it does not fully understand: a key it does not know, and a value of the wrong form, are left out with a warning, and the command goes on.

  For `@bemoje/monorepo`:

  - New `getDevkitSettings(workspace)`: the `devkit` field of a workspace's package.json, checked, as `{ settings, problems }` (`DevkitSettings`, `ConfigProblem`). It never throws.
  - **Changed, and no longer throwing:** `getLibPlatform` returns `{ platform, problems }`, `getAppBuildOptions` returns `{ options, problems }`, `getAppBundleExternals` has `problems` in what it returns, and `ChangesetStatus` has `problems`.
  - **`Workspace.packageJson` is a `WorkspacePackageJson`:** the `PackageJson` of `@bemoje/types` with the typed `devkit` field, so a wrong platform or an unknown build setting does not compile.
  - **Removed:** `findWorkspacePackageName` (it is `findWorkspace(name)?.name`) and `getAllWorkspacePaths` (it is `getWorkspaceDirpaths`).
  - `getWorkspaceDirpaths` leaves out the repo root where a pattern of `workspaces` names it, under any spelling, and the new `getWorkspaceProblems` names that pattern. The root is the repo, not one of its workspaces.
  - New `getWorkspaceSrcDirpath(workspace, from?)` and `getWorkspaceSrcDirpaths`: the src folder of a workspace, which everything that needs it asks. New `getWorkspaceBuildDirpath`: the folder a workspace is built in.
  - New, beside `LibBuiltFile`: `AppBuiltFile` (the bundle, its source map and the bin of a built app), `BuiltPackageFile` (package.json and README.md of every build) and `WorkspaceBuildFile` (the files of a workspace that a build reads).
  - New `getYarnCommand`: how yarn is started, which `runYarn` uses. `runYarn` always starts it through cross-spawn.
  - Fixed: `getMissingDependencyCommands` added a workspace with no scope that is imported by a subpath (`plain/sub`) under the name `plain/sub`.
  - `getLibBundleExternals` no longer leaves out `type-fest` and the `@types/` packages by their names. It changed no build: they are devDependencies wherever they are used.

  For `@bemoje/devkit`:

  - `platform-check` is the strict check of the config: it fails on every problem in the `devkit` field of a workspace's package.json and in the `workspaces` patterns, and names each.
  - `changeset status` and `build-app` print such a problem as a warning and go on.
  - `fix-missing-dependencies` adds a workspace with no scope that is imported by a subpath under its own name.

- 9a81639: devkit and `@bemoje/monorepo` start every process through the functions of the new `@bemoje/run`, by what is to be started and not by which package manager the repo uses.

  - New `runInstall({ frozen?, ...options })` in `@bemoje/monorepo`: installs by the package manager of the repo. Its options, result and error are those of `runYarn` of `@bemoje/run`.
  - `getPackageManager(dirpath?)` gives the package manager of a repo (yarn, pnpm or npm), from the `packageManager` field of the root package.json, then from the lock file, and how it does each thing (`PackageManager`: `install`, `add`, `remove`, `inWorkspace`, `inWorkspaces`, `clearCache`, `lockfile`, `workspaceRange`).
  - `repo.config.ts` has a `programs` section: for each program devkit starts by name, how it is started (`{ run: 'program' | 'bin' | 'package' | 'ts', ... }`). devkit has a built-in way for each (`BuiltInRepoPrograms`: npm, prettier, tsup, changeset, publint, attw, editor), so a repo declares only what differs. `runRepoProgram(name, args?, options?)` starts one, with the options, result and error of `runPkgScript` of `@bemoje/run`, and `getRepoPrograms` gives the table. A wrong entry is a problem and the built-in way is used.
  - Removed from `@bemoje/monorepo`: `runChild`, `ChildResult`, `RunChildOptions`, `runYarn`, `getYarnCommand`, `getWorkspacesForeachArgs`, `DevkitCommandTemplates` and `findPackageBin`. Use `@bemoje/run`: `runPkgScript` for a script of the package.json, `runNpmBin` for the bin of an installed package, `runDlx` for a package that is not installed, `runYarn` for yarn itself. `getMissingDependencyCommands(workspace, imports, packageManager)` takes the package manager and returns each command as the package manager and its arguments (`ProgramCall`), which `RUN_FUNCTION_OF_PACKAGE_MANAGER[packageManager]` starts.
  - devkit: `dk config` opens the file with `programs.editor`. `dk for ws`, `dk for wsp` and `dk for wss` work with yarn, pnpm and npm. `dk report repo` shows the programs, also with `--json`. `create-libs-workspace` installs once, in the root.

- 7992897: The exports of a lib are the files directly in its `src/` and `src/types/` folders, one export a file, named as the file.

  - `createLibIndexFiles` reads only the files directly in `src/` and in `src/types/` (which may be missing). A file in any other folder of `src/` is internal to the lib, and no longer in its index or its `exports`. A folder with an `index.ts` of its own is no longer exported as that folder, and a folder or file named `internal` is no longer a special case: `src/foo.internal.ts` is a file of `src/` like any other.
  - The index re-exports each file of `src/`, then of `src/types/`, each folder sorted, by its own name and nothing else of it, so that no other name of a file can get out of the lib: `export { foo } from './foo'`, and `export type { Foo } from './types/Foo'` for a name the file exports as a type only. It no longer writes `export * from`. The `exports` of the package.json have `"./foo": "./src/foo.ts"` for a file of `src/` and `"./Foo": "./src/types/Foo.ts"` for a file of `src/types/`.
  - Each of those files exports one name, the name of the file: a value (function, class, const, enum) in `src/`, a type (interface, type alias) in `src/types/`. It may also be the default export of the file (`export default foo`). `createLibIndexFiles` returns a problem for a file that exports nothing, more than one name, a name other than its own, another default export or `export * from`; for a type in `src/` and a value in `src/types/`; and for a name that is a file in both folders, which is one entry of the `exports`. A file with a problem is still in the index when it exports its own name, as the kind it exports it as (so that the index of a misplaced file still loads), and is not in the index when it does not. What a file exports is read with the TypeScript parser alone, without a type checker.
  - The test of the index is `src/tests/index.test.ts`, and imports `'../index'`. `fix-index-ts` writes it there, and removes the old `src/index.test.ts` (with `--add-to-staged`, it stages the removal).
  - `fix-index-ts` fails for every problem, after it wrote everything else, with each problem printed and what to do about it.

- 7992897: The imports of a file are read by TypeScript's parser. They were found with regular expressions, which missed an indented import and the second of two imports on one line, threw on an import with attributes (`with { type: 'json' }`), and counted a comment inside a multi-line import as a name.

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

- 7992897: Every export of `@bemoje/monorepo` is declared in a file of its own, named as the export: a value in `src/<name>.ts`, a type in `src/types/<Name>.ts`. So the types that were declared beside a function have subpaths of their own (`import type { ChangesetStatus } from '@bemoje/monorepo/ChangesetStatus'`), and the index exports each one by name. **Removed:** the subpath `@bemoje/monorepo/SemanticExtnamePrefixes`, a file internal to the package that no index exported.
- 8c87e04: `Workspace` is a class: `Workspace.read(dirpath, root?)` (undefined for a package.json without a name) or `new Workspace({ path, root, packageJson })`. Getters read no file; `files()` and `sourceFiles()` read the disk at each call. Every path it gives is from the repo root; `root` is absolute, and `ws.absolute(path)` makes a path absolute.

  **Removed**, each replaced by a member:

  - `readWorkspace(dir, root)`: `Workspace.read(dir, root)`
  - `getWorkspaceKind(ws)`: `ws.kind`
  - `getWorkspaceSrcDirpath`, `getWorkspaceExamplesDirpath`, `getWorkspacePackageJsonPath`, `getWorkspaceBuildDirpath`, `getWorkspaceDistDirpath`, `getWorkspaceEntryPoint`: `ws.srcDir`, `ws.examplesDir`, `ws.packageJsonPath`, `ws.buildDir`, `ws.distDir`, `ws.entryPoint`
  - `ws.relativePath`: `ws.path` (it was absolute)
  - `getDevkitSettings(ws)`, `getLibPlatform(ws)`, `getAppBuildOptions(ws)`: `ws.devkitSettings`, `ws.platform`, `ws.buildOptions`
  - `getWorkspaceFiles(ws)`, `getWorkspaceSourceFiles(ws)`: `ws.files()`, `ws.sourceFiles()`, paths from the repo root

  New: `ws.isPrivate`; `TS_EXTENSIONS`, `JS_EXTENSIONS` and `braceOfExtnames`. `moveWorkspaceBuild` resolves with, and `getWorkspaceSrcDirpaths` returns, paths from the repo root.

- 36e7c97: `platform-check` fails on a glob of a tag that names a place where no file is: after a folder is moved or removed, the tag would take nothing and say nothing. A glob is of a place when it has a wildcard or a placeholder and no `**/` in front (`libs/node/src/internal/**`, `<lib>/src/*/**`, also with `!`). A glob of a name anywhere (`**/*.benchmark.*`) is not checked. The files are those git holds or does not ignore.

  For `@bemoje/monorepo`: **Changed:** the third argument of `getRepoFileProblems` is what `getRepoTags` returns (`tags` and `placeholders`), not its `tags` alone.

- 61ea46c: For `@bemoje/monorepo`:

  - **An ignore file is a config file of its tool** (`git: ['.gitattributes', '.gitignore']`), and a tool names the ignore files it honours by file name: `ignoredBy: ['.gitignore']`. A name that is no root config file does not compile, and is a problem of the config. `RepoConfig` and `defineRepoConfig` have a second type parameter for the names of the root files.
  - **A config file that is code decides a tool's result together with every file of the repo it imports, which the import graph finds.** Nothing has to declare it. `createDependencyGraph` has the option `includeConfigs`. It leaves out the build folders (`dist`, `.dist`), no longer `dist|coverage`.
  - **The readers of the repo config never throw over what it says:** `findRepoConfig` and `loadRepoConfig` return `{ config, problems }`, `readIgnoreFileGlobs(root, file)` and `parseReadsComments(code, file)` return `{ globs, problems }`. New `parseRepoConfig`: an unknown key is left out, a wrong value gets its default, each with a problem. `loadRepoConfig` still throws where there is no repo.config.ts at all.
  - **`semanticExtnamePrefixes` is partial:** a prefix with no description is not in the table. `SemanticExtnamePrefix.examples` is renamed to `example`: an example file is `*.example.*`, and `examples` is only the name of the folder in the root of a workspace (new `getWorkspaceExamplesDirpath`).
  - `readWorkspace` returns undefined for a workspace whose package.json has no name, and `getWorkspaces` leaves it out. `getWorkspaceProblems` names such a workspace too.
  - New `RepoRootFile`, `RepoFolder`, `WorkspaceFolder`, `WorkspaceEntryFile` and `getWorkspacePackageJsonPath`: the names of the files and folders of a repo and of a workspace, each defined once. `createLibIndexFiles` no longer leaves out a folder named `old` or `examples` in src.
  - New `isTypesPackageName`. `summarizeDependencies`, `getImportsRecursively` and `getWorkspaceDependencies` say whether a package is imported for its types only (`typeOnly`), and `getMissingDependencyCommands` makes such a package a devDependency by that fact, no longer by the names `type-fest` and `@types/`.
  - **Removed, since nothing used them:** `getAllWorkspacePackageJsonPaths`, `getAllWorkspacePackageJsons`, `getAllWorkspacePackageNames`, `getLibDirnames`, `getWorkspaceDependencyProblems`, `resolveModuleImportPath`, `semverVersionBump`, `getTsconfigPaths` and `getWorkspaceTestFiles`.

  For `@bemoje/devkit`:

  - `run` runs a tool again when a file that the tool's config imports has changed: a rule of the repo's own ESLint plugin, or a helper that eslint.config.ts imports. The record of the runs has a new format, so the first run after the update runs every task once.
  - `run`, `repo`, `config`, `create-libs-workspace`, `build-readme` and `fix-vitest-imports` print a problem of repo.config.ts, of .gitignore or of a `// @reads` line as a warning and go on. `platform-check` fails on each of them, on a missing repo.config.ts, and on a workspace with no name.
  - `repo` prints the ignore files by the tools that honour them, and what .gitignore leaves out. Its JSON has `problems`.
  - `build-readme` formats the README of every workspace, wherever the workspace is. `clear-node-modules` finds the `node_modules` and `dist` folders from the workspaces patterns.
  - `fix-missing-dependencies` adds a package as a devDependency when it is imported for its types only. `type-fest` imported as a value now goes to `dependencies`.
  - `lines-of-code` counts as examples the `examples` folder in the root of a workspace and the `.example.` and `.benchmark.` files.
  - `build-lib` prints the line for a version that is already published in green, as `build-app` does.

- dfdd823: For `@bemoje/monorepo`:

  - New `defineRepoConfig`, with the type `RepoConfig`: the `repo.config.ts` in the root of a repo, which says what no file of a tool's own says: the config files by tool (an ignore file is one of its tool's), what each semantic extname prefix means, and for each tool the files it works on and the ignore files it honours. `loadRepoConfig(root)` loads it, `getConfigFileNamesByKey(config)` gives the names of the config files by what they configure, and `getRepoConfigFiles(root, config)` their paths, those of a workspace for every workspace.
  - New `readIgnoreFileGlobs(root, file)`: the patterns of a file written as .gitignore is, as globs, read as ESLint reads them. New `parseReadsComments(code, file)`: the globs of the `// @reads` lines at the top of a test file, for a test that reads files it does not import.
  - `SemanticExtnamePrefix` has `spec` and `config`, and no `wip` any more: a file that used `.wip.` is a `.temp.` file. A `.spec.` file is a test as a `.test.` file is (`TestExtnamePrefixes`): `isTestFile` and the `includeTests` option of `createDependencyGraph` take both.
  - `SemanticExtnamePrefixDescriptions` is removed: what a prefix means is in the repo.config.ts of the repo.

  For `@bemoje/devkit`:

  - The tasks of `run` take what they know of the repo from the `repo.config.ts` in its root, and `run` says in one line that it needs one where there is none. What git leaves out is read from .gitignore.
  - A test says what it reads without importing it in `// @reads <glob>` lines at its top, and the test task runs it again when one of those files changes.
  - `build-readme` writes the table of the semantic extname prefixes from repo.config.ts.

- 6ac6033: `repo.config.ts` says what each file of the repo is with tags, and the tools name tags where they wrote globs.

  - A `tags` section replaces `configFiles` and `semanticExtnamePrefixes`. A tag is a glob, a list of globs, or `{ files, any, all, not, what }`. A list is read in order as a .gitignore is: a later glob decides over an earlier one, and a glob with `!` in front takes a path out again. In a glob, `<workspace>`, `<lib>` and `<app>` stand for the folders of the workspaces.
  - A tool names tags: `files: ['code', '!ignored']` and `configuredBy: ['eslint', 'typescript']`. `ignoredBy` is gone: what .gitignore leaves out is the tag `ignored`. vitest's `tests` and `coverage` are queries too, and no longer `{ include, exclude }`.
  - devkit provides `ignored`, `root`, `workspace`, `lib`, `app`, `private` and `published` to every repo (`RepoProvidedTag`), made from the .gitignore of the root and the package.json files.
  - A repo.config.ts of the old shape gives one problem for each old key, and the command goes on with the defaults.
  - `@bemoje/monorepo`: `getRepoTags`, `getRepoFileProblems`, `listRepoFiles` and `RepoProvidedTag` are new. `getConfigFileNamesByKey` and `getRepoConfigFiles` are removed: ask the files of a tag instead. `RepoConfig` and `RepoToolFiles` take the names of the tags as their type parameter, and `RepoVitestGlobs` is removed.
  - `dk repo` prints the tags with the number of files each has. `dk repo tags <file...>` prints the tags of each file, and `dk repo files <query...>` the files a query selects (`ts !test lib`, `source+config` for either).
  - `platform-check` fails for a file in git that has the tag `temp`, for a file in git that has no tag, and for a tag of config files that names a file which is not there and which git does not ignore.
  - The README has a table of the tags (`build-readme`).

- e2af5c2: The tsup config of a lib is `tsup.config.ts`, where it was `tsup.config.mjs`: `build-lib` builds with it, `create-libs-workspace` writes it, and the changeset status counts a change of it (`WorkspaceBuildFile.tsupConfig`). Rename the config of each lib; as TypeScript it is typechecked with the rest of the repo.

### Minor Changes

- 90d116e: - devkit has a command `run <names and globs...>` that runs tasks of the repo: the two gates (`precommit`, `prepush`) and each fixer and check they are made of (`run --list` names them). A task is skipped when nothing it reads changed since it last passed, by a record of file hashes in `.cache/tasks/record.json`, and works on the changed files where it can: Prettier on the changed files, ESLint and the tests on the changed files and what imports them. Tasks that have no order between them run side by side (`--concurrency`, 4 by default). `--plan` prints what would run and why, `--force` ignores the record, and a glob after the names narrows the run to those files.
  - `fix-missing-dependencies` prints what its `yarn add` commands write through its logger, and no longer holds the process while one runs.
  - `missing-coverage-files` finds the vitest config whichever of vitest's own file names it has (`vitest.config.ts`, `.mts`, `.js`, `.mjs` and so on), not only `vitest.config.js`.
  - `fix-empty-files` deletes only what is in the repo it is run for: it resolved the files against the current folder.
  - `runChild` takes a `signal`: when it is aborted the child is ended, with every process it started.
- c8a2b61: For `@bemoje/devkit`:

  - **`devkit.config.json` is not read any more**, and no command writes one: delete it and `devkit.config.schema.json`. Its templates are gone with it. `create-libs-workspace` writes the files of a new lib as devkit has them, and the tsup config it writes spreads `tsup.config.base.ts` of the root. The editor of `config` is `programs.editor` of `repo.config.ts`.
  - New command `repo`: prints what `repo.config.ts` declares and what follows from it, as the tasks of `run` have it: every config file by what it configures, the workspaces with their kind, what the ignore files leave out, and for each tool how many files it works on and how many decide its result. `--files` lists the files, `--json` prints all of it as JSON.
  - `build-readme` fills three more placeholders of the root template: `<!-- APPS_LIST -->` (the apps with their description), `<!-- CONFIG_FILES_TABLE -->` (the config files of repo.config.ts) and `<!-- WORKSPACES_TABLE -->` (the patterns of `workspaces` with the workspaces each one matches).
  - `create-libs-workspace --dryRun` prints the content of each file it would write.

  For `@bemoje/monorepo`:

  - New `findRepoConfig(root)`: the repo.config.ts of a root where there is one, with the problems found in it. New `getRepoConfigFilepath(root)`, and `getConfigFileNamesByKey(config)`: the names of the config files by what they configure, those of the root and those of a workspace.

- 11ca701: Two things that went wrong silently now fail and say what to do.

  - `fix-index-ts` fails for two files of a lib that have the same name (`src/one/types.ts` and `src/two/types.ts`). An entry of a lib's `exports` is the name of a file without its folders, so the two were one entry, which stood for the last of them, and the other could not be imported by itself. It still writes everything else first. `createLibIndexFiles` returns them as `problems`.
  - `publish` refuses a build that depends on a workspace that is private (in its dependencies or peer dependencies): npm does not have that workspace, so the published package could not be installed. It fails before anything is published, and not for a version that npm already has. `getPrivateWorkspaceDependencies` is new in `@bemoje/monorepo`.

- 9bffefa: For `@bemoje/monorepo`:

  - New `findWorkspaceContaining(path)`: the workspace that a path is in, the innermost one where workspaces are nested. New `findImportedWorkspace(specifier)`: the workspace that a package name, or a name with a subpath, names. `findWorkspace` also takes an absolute path.
  - New `getWorkspaceKind(workspace)` and `WorkspaceKind`: whether a workspace is a lib or an app, by the folder it is directly in. `getLibWorkspaces`, `getLibNodeTies`, `getWorkspaceEntryPoint`, `getMissingDependencyCommands` and `getChangesetStatus` decide by it. They went by `origin`, which is the name of the checkout folder for a workspace that lies in the repo root, so such a workspace counted as a lib in a checkout folder named `libs`.
  - New `LibBuiltFile`: the files of a built lib by what they are (`code`, `types`, `sourceMap`).
  - `getWorkspaceDirpaths` takes the repo root, leaves out a folder with no package.json, and gives its paths sorted. `getWorkspaces` is built on it.

  For `@bemoje/devkit`:

  - The tsup config that `create-libs-workspace` writes from the built-in template no longer has `dtsResolve`, which is no option of tsup.
  - `publish` reads NPM_TOKEN from the .env file with node's own parser: a line that starts with `export`, a comment after a value and spaces around the `=` are understood.

- 3b33daf: - `getWorkspaceSelfImports` also gives each import statement as it is in the file (`statement`) and as it should be (`fixedStatement`), so a caller can replace that one statement and nothing else in the file.
  - `createLibIndexFiles` gives `export {}` as the index of a lib that exports nothing: an empty file is not a module, so the lib's index test could not import it.

### Patch Changes

- 543e3fc: `getFileImports` loads the typescript package at its first call, not when the library is imported: a program that imports a function of the library and never parses a file starts about 0.4 s sooner.
- e4a4ef9: A TSDoc comment written on one line (`/** text */`) counts: `tsDocExtractAllComments` did not find it, so `getNamedExportTsDocSummary`, `checkLibsTsDoc` and `missing-tsdoc-files` reported the export as having no TSDoc. A plain `/* ... */` block before a TSDoc comment no longer shifts where that comment ends.
- Updated dependencies [7992897]
- Updated dependencies [7992897]
- Updated dependencies [5583518]
- Updated dependencies [8e37b9c]
- Updated dependencies [7992897]
  - @bemoje/path@3.0.1
  - @bemoje/queue@4.0.0
  - @bemoje/run@0.1.0
  - @bemoje/tags@0.1.0
  - @bemoje/types@4.0.0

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
