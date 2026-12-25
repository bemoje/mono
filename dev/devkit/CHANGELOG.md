# @bemoje/devkit

## 8.0.0

### Major Changes

- e042c42: The tasks `precommit`, `prepush` and `prepublish` are gone, and so are `dk tasks precommit` and `dk tasks prepush` (and their aliases `prec`, `prep`). A gate is a `dk run` with its list of tasks, a script of the root package.json:

  ```
  dk run install empty-files dash-chars index-ts missing-dependencies readme eslint prettier typecheck --fix
  dk run install empty-files dash-chars index-ts missing-dependencies readme eslint prettier typecheck knip platform-check test --fix
  dk run install empty-files dash-chars index-ts missing-dependencies readme eslint prettier typecheck knip platform-check coverage --fix --force
  dk run install eslint prettier typecheck knip platform-check coverage --force
  ```

  The first is the gate before a commit, with no test; the second adds the checks and the tests that a change affects; the third runs all the tests with coverage in place of those; the last only checks.

  `missing-tsdoc-files` (`dk tasks missing-tsdoc-files`, `mtf`) is gone: ESLint checks that each value export of a lib has a TSDoc summary (`jsdoc/require-jsdoc`, `jsdoc/require-description`), and `bemoje/one-named-export` that it has a file of its own.

  `workspace-imports` (`dk tasks workspace-imports`, `wsi`) is gone: ESLint reports an import of a workspace by its own name, a subpath too, and fixes it (`bemoje/no-self-imports`).

  `coverage` stops at its first failing test (`--bail 1`). `test` prints with vitest's `agent` reporter, where it printed a dot for each test.

- 4a77483: `createLibIndexFiles` returns a problem for a default export in a file directly in `src/` or `src/types/`, also when it is of the name of the file and beside the named export. It also returns one for a file of any other folder of `src/` that exports more than its own name (a type or helper beside it, a default export, `export *`); an internal file exports its own name, or nothing. A file of a lib exports one name, the name of the file. The task `index-ts` of devkit reads every file of `src/` for it, and fails a repo whose internal files do not follow it.
- 6267039: The `readme` task writes the root README.md in place, between `<!-- NAME_START generated, overwritten -->` and `<!-- NAME_END -->` tags, as it does the exports of a lib: no template file, and the rest of the README stays as it is written. The README of a lib needs the new start tag.

### Minor Changes

- ae9f5bf: A run that passes leaves no task stale: a task that read a file a later task then rewrote (with `--fix`, a fixer after it) runs again at once, in a next round, with what comes after it; at most 3 such rounds, then the run fails and names the tasks and files that undo each other. The summary says `ran again (n): <tasks>, after <task> wrote <file>` in place of the notes "sees the change at its next run".
- a7e701f: The gates are no longer refused for fixers that each write what the other reads: `dk run` orders them and prints a warning in yellow for each task that may have to come last. With `--fix`, `prettier` runs after the other fixers and `eslint`, and `knip` depends on `index-ts` and `missing-dependencies`.
- 12fcfa0: The task `todo-tests` (`tt`) fails while a test file holds `it.todo`, `test.todo` or `describe.todo`, read from the syntax of the file. The gates `prepush`, `prepublish` and `ci` run it; `precommit` does not.
- 1faa68e: `typecheck` starts `vue-tsc` where repo.config.ts names it as the checker (`tools.typescript.checker`), and runs again when a `.vue` file changes.

### Patch Changes

- dfcc6a5: The help says what the root README said of the commands: how a run is decided, what each gate holds, what `platform-check` fails on, `// @reads` for a test, where a build goes, and `yarn DK`.
- 7c3350e: What is thrown on after a failure is always an Error: any other thrown value is its `cause`.
- 4d0111e: `dk tasks todo-tests` is a command, as it is for every other task.

## 7.0.3

### Patch Changes

- 8e59a77: `helpConfiguration()` is renamed `extendHelp()`, and its callback is required. `setHelp()` is removed: replace a method of the `Help` in `extendHelp()` in place of a `Help` of your own. `setHelpSettings({ recursive: true, ... })` sets the settings of the help (`HelpSettings`), as `Help.setSettings()` does.
- e02daab: The source is formatted anew, by the new ESLint config: arrow functions have a body in braces. Nothing changes in what the package does.

## 7.0.2

### Patch Changes

- 514b6b6: Rebuilt with the current versions of the libraries that are bundled into it.

## 7.0.1

### Patch Changes

- 8fe8fe7: Commands run in the repo root as it is written on disk: started from a folder in another case (`c:/` for `C:/`, as VS Code starts a terminal), vitest loaded itself twice and no test ran.

## 7.0.0

### Major Changes

- 84bdb1b: The tasks `test-coverage` and `missing-coverage-files` are one task, `coverage` (alias `cov`): it runs every test with coverage, then fails for a file that is not covered in full. A run given arguments for vitest is not checked.

### Patch Changes

- 3d43758: In the help, a line of a description that is wrapped goes on at the indent of that line, not at the start of the line.
- 017fe36: An option may be written without a short flag: `addOption('--dry-run')`, `addOption('--path [p]')`. `parseOptionFlags` gives `short: undefined` for one.
- 9a6150b: With `fix`, the `readme` task runs after `empty-files` and `dash-chars` and before `eslint` and `prettier`, so the README it writes is formatted in the same run.
- a31d2de: The table of tags in the README has no count of files, which changed with every file added and left the README out of date.

## 6.0.1

### Patch Changes

- 3a27c94: Rebuilt with the current versions of the libraries that are bundled into it.

## 6.0.0

### Major Changes

- fbf41a4: - A command has only the aliases that its help lists. Those made from its initials are gone: `ba` (`build-app`), `bl` (`build-lib`), `c` (`config`, which keeps `cfg`), `p` (`publish`), and those of the commands of `changeset`.
  - `repo tags` is `report tags` and `repo files` is `report files`, each with its own `--json`.
- 3a5530d: The help lists every command below the root, grouped, each with its alias path (`rp t | tags`).

  - `reports` is `report` (alias `rp`).
  - `ws`, `wsp` and `wss` are commands of `for` (alias `f`): `dk for ws <workspace> ...`, `dk for wsp ...`, `dk for wss ...`.
  - The alias of `changeset` is `ch`, where it was `chs`.
  - New aliases: `r` (`run`), `ba` (`build-app`), `bl` (`build-lib`), `pub` (`publish`), one for each command of `report` and `changeset`, and the alias of each task under `tasks`.

- 6091b1e: Every task of `run` is a command of its own under `tasks` (alias `t`): `devkit tasks eslint [globs...]` is `devkit run eslint [globs...]`, with `--plan`, `--force`, `--concurrency`, and `--fix` where the task can repair what it checks.

  - Removed, each replaced by the task of that purpose: `fix-empty-files` (`tasks empty-files --fix`), `fix-dash-chars` (`tasks dash-chars --fix`), `fix-index-ts` (`tasks index-ts --fix`), `fix-workspace-imports` (`tasks workspace-imports --fix`), `fix-missing-dependencies` (`tasks missing-dependencies --fix`), `fix-all` (`run empty-files dash-chars index-ts workspace-imports missing-dependencies --fix`) and `build-readme` (`tasks readme --fix`). Without `--fix` each only checks. `missing-tsdoc-files`, `missing-coverage-files` and `platform-check` keep their names under `tasks` and are tasks: skipped when nothing they read changed, unless `--force`.
  - Gone with them: the arguments `[dirnames...]` and `[wsPaths...]`, and the options `--yes`, `--add-to-staged`, `--ignore`, `--dryRun` (the run without `--fix` lists the same), `--quiet`, `--silent`, `--workspaces`, `--fixes` and `--check` (`missing-coverage-files` always fails on a file that is not covered).
  - The first option that is none of the command's, and every word after it, go to the tool of the task, for `eslint`, `prettier`, `knip`, `typecheck`, `test` and `test-coverage`: `devkit tasks eslint --max-warnings 0`, `devkit tasks test libs/array -t 'a name'`. A `--` before them does the same (`devkit tasks eslint -- --max-warnings 0`), but PowerShell drops a bare `--` before yarn sees it. Such a run is never skipped and is not recorded as a pass. It is refused for a task that starts no tool, and when more than one task is named.

- 2b17460: `devkit` without words prints its help; it opened the prompt where a command was chosen and its arguments and options filled in. The prompt is removed.
- 280cefc: The help of devkit lists each command with a summary of one line. The rest is in the help of the command itself (`devkit tasks eslint --help`), and `run --list` shows the summaries.

  - The commands that print a report are commands of `report`, under a shorter name: `repo` is `report repo-details` (alias `repo`), `count-lines-of-code` is `report count-lines`, `list-imported-dependencies` is `report deps`, `list-imported-node-dependencies` is `report node-deps`, `list-imports-recursively-for` is `report deps-for`, `list-lib-module-exports` is `report lib-exports`, `list-import-statements` is `report import-statements` and `list-imported-files` is `report imported-files`.
  - Removed: the options `--filepath` and `--dirpath` of `config`.
  - New aliases: `cfg` (`config`) and `cl` (`report count-lines`).
  - `report import-statements` prints one import for each file a lib exports, by its subpath (`import { arrFindIndices } from '@bemoje/array/arrFindIndices'`), as `import type` for a type.

- c8a2b61: For `@bemoje/devkit`:

  - **`devkit.config.json` is not read any more**, and no command writes one: delete it and `devkit.config.schema.json`. Its templates are gone with it. `create-libs-workspace` writes the files of a new lib as devkit has them, and the tsup config it writes spreads `tsup.config.base.ts` of the root. The editor of `config` is `programs.editor` of `repo.config.ts`.
  - New command `repo`: prints what `repo.config.ts` declares and what follows from it, as the tasks of `run` have it: every config file by what it configures, the workspaces with their kind, what the ignore files leave out, and for each tool how many files it works on and how many decide its result. `--files` lists the files, `--json` prints all of it as JSON.
  - `build-readme` fills three more placeholders of the root template: `<!-- APPS_LIST -->` (the apps with their description), `<!-- CONFIG_FILES_TABLE -->` (the config files of repo.config.ts) and `<!-- WORKSPACES_TABLE -->` (the patterns of `workspaces` with the workspaces each one matches).
  - `create-libs-workspace --dryRun` prints the content of each file it would write.

  For `@bemoje/monorepo`:

  - New `findRepoConfig(root)`: the repo.config.ts of a root where there is one, with the problems found in it. New `getRepoConfigFilepath(root)`, and `getConfigFileNamesByKey(config)`: the names of the config files by what they configure, those of the root and those of a workspace.

- e2af5c2: The tsup config of a lib is `tsup.config.ts`, where it was `tsup.config.mjs`: `build-lib` builds with it, `create-libs-workspace` writes it, and the changeset status counts a change of it (`WorkspaceBuildFile.tsupConfig`). Rename the config of each lib; as TypeScript it is typechecked with the rest of the repo.

### Minor Changes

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

- b506f62: - `run` takes `--fix` (`-x`): each task that can repair what it checks does so. Without it, every task only checks: `empty-files`, `dash-chars`, `index-ts`, `workspace-imports` and `missing-dependencies` fail and name what they would fix, `readme` fails and names each README that is not as it would be written, and `install` installs from the lockfile as it is. No task has `fix-` or `build-` in its name: what a task does depends on `--fix`.
  - One task where there were two: `eslint` (was `eslint-check` and `eslint-fix`), `prettier` (was `prettier-check` and `prettier-fix`) and `install` (was `install` and `install-frozen`).
- 90d116e: - devkit has a command `run <names and globs...>` that runs tasks of the repo: the two gates (`precommit`, `prepush`) and each fixer and check they are made of (`run --list` names them). A task is skipped when nothing it reads changed since it last passed, by a record of file hashes in `.cache/tasks/record.json`, and works on the changed files where it can: Prettier on the changed files, ESLint and the tests on the changed files and what imports them. Tasks that have no order between them run side by side (`--concurrency`, 4 by default). `--plan` prints what would run and why, `--force` ignores the record, and a glob after the names narrows the run to those files.
  - `fix-missing-dependencies` prints what its `yarn add` commands write through its logger, and no longer holds the process while one runs.
  - `missing-coverage-files` finds the vitest config whichever of vitest's own file names it has (`vitest.config.ts`, `.mts`, `.js`, `.mjs` and so on), not only `vitest.config.js`.
  - `fix-empty-files` deletes only what is in the repo it is run for: it resolved the files against the current folder.
  - `runChild` takes a `signal`: when it is aborted the child is ended, with every process it started.
- 4f50a9b: `dk run --select` (`-s`) picks the tasks to run in a checkbox of them all, where the tasks named are checked already: typing narrows the tasks, tab checks one, and enter runs them. The globs given still narrow the run, and checking none, or Ctrl+C, runs nothing.
- 39ee88c: Each task that a run starts prints a line when it starts and when it ends, with how long it took: `[eslint]: started`, then `[eslint]: passed in 4.2 s`, or on stderr `failed after 4.2 s` or `stopped after 4.2 s`.
- 2087d13: `ws`, `wsp` and `wss` are commands like the others: `devkit for ws --help` shows its help, an option of devkit goes before the workspace (`devkit for ws --debug string run test`), and they print the `[START]` and `[DONE]` lines with `--debug`. Every word after the workspace goes to the package manager as it is, as before. Without a workspace they fail with `Missing argument`, where they printed their usage.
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

### Patch Changes

- ae2e48d: `--version` and the description are built into the bundle, and no longer read from a package.json that is looked up from the path the command was started by.
- e0a5237: - `report count-lines` names its last column `lines`.
  - A command without a summary prints no `[START]` line.
- 3b33daf: - `fix-workspace-imports` rewrites only the import statement it reports. It replaced the package name everywhere in the file, so a second import of the workspace got the first one's target, and a subpath import or a plain string holding the name was changed too. It now exits with an error when an import could not be fixed.
  - `fix-missing-dependencies` exits with an error when one of its `yarn add` commands fails. It exited with 0.
  - `fix-dash-chars` fixes the files git tracks and the new ones it does not ignore, dot folders such as `.changeset` included, and leaves alone what git ignores. A file that is not UTF-8 text is never rewritten. It needs a git repo now.
  - `fix-index-ts` writes `export {}` as the index of a lib that exports nothing, so `fix-empty-files` no longer deletes an index that `fix-index-ts` then writes again.
  - `create-libs-workspace` formats the files it writes with prettier (`tsconfig.paths.json` failed `prettier-check` after it), and the README of a new lib has the markers that `build-readme` writes the lib's exports between.
- a6b03a7: The stdout of a command holds only what the command prints: `devkit --version` prints the version alone, and `devkit repo --json` is JSON. The `[START]` and `[DONE]` lines are printed only with `--debug`, and not for the help, the version or a command line that is wrong. The log lines of a command two levels down name it in order (`devkit repo tags`, it was `repo devkit tags`).
- 4cc2cb7: A command logs with `console`: its lines no longer start with the name of the command and a tag such as `[INFO]` or `[WARN]`.
- 4cc2cb7: `platform-check` lists the libs declared node and neutral only when the check fails. The warnings for a lib that declares no platform are printed as before.
- 43942ea: The `prettier` task starts Prettier itself, with its arguments in the task. It no longer runs the scripts `prettier-check:files` and `prettier-fix:files` of the root package.json, so a repo needs neither.
- 0a73b4b: `build-app` and `build-lib` pack the build with `npm pack` themselves and give publint the tarball. publint started npm before, and with tinyexec 1.5.0 that fails on Windows (`Cannot find module ...\node_modules\npm\bin\npm-cli.js`), so every build failed its publint check.
- 4f50a9b: The root README.md that the task `readme` writes no longer shows the test coverage, so the task no longer waits for `test-coverage`: it runs with the fixers, after Prettier.
- 1927a87: `dk run` plans a run in about a third of the time: `dk run precommit --plan` took 14 s in this repo and takes 5 s. To test a glob of a task against one of its files, the path was resolved against the root and made relative again, for every glob and every file. A path that is in the form the runner keeps already is now taken as it is. What is planned and run is unchanged.

  A task with more files than fit on one command line finds the folders to give in their place in milliseconds: with a thousand folders it took over half a second.

- 6c6fe20: `dk run` no longer makes a task wait for one that writes into a folder the first leaves out. Where the folder a task writes in is not there yet, every task whose globs could match a file in it waits for the writer. A task that leaves that folder out as a whole (`'!out/**'`) could not read from it, and waited all the same, because only the globs that take files were looked at.
- a85cb95: The tasks `eslint`, `test`, `test-coverage`, `typecheck` and `knip` of `dk run` start their tool themselves, with every argument in the task, as `prettier` does. They no longer run the scripts `eslint-check:no-cache`, `eslint-fix:no-cache`, `test`, `test-coverage`, `typecheck` and `knip-check` of the root package.json, so a repo needs none of them. The task `knip-check` is named `knip`. A list of files may take 30,000 characters before folders stand in for files (it was 7,000).
- 11ca701: Two things that went wrong silently now fail and say what to do.

  - `fix-index-ts` fails for two files of a lib that have the same name (`src/one/types.ts` and `src/two/types.ts`). An entry of a lib's `exports` is the name of a file without its folders, so the two were one entry, which stood for the last of them, and the other could not be imported by itself. It still writes everything else first. `createLibIndexFiles` returns them as `problems`.
  - `publish` refuses a build that depends on a workspace that is private (in its dependencies or peer dependencies): npm does not have that workspace, so the published package could not be installed. It fails before anything is published, and not for a version that npm already has. `getPrivateWorkspaceDependencies` is new in `@bemoje/monorepo`.

- 7992897: Every export of `@bemoje/monorepo` is declared in a file of its own, named as the export: a value in `src/<name>.ts`, a type in `src/types/<Name>.ts`. So the types that were declared beside a function have subpaths of their own (`import type { ChangesetStatus } from '@bemoje/monorepo/ChangesetStatus'`), and the index exports each one by name. **Removed:** the subpath `@bemoje/monorepo/SemanticExtnamePrefixes`, a file internal to the package that no index exported.
- 9bffefa: For `@bemoje/monorepo`:

  - New `findWorkspaceContaining(path)`: the workspace that a path is in, the innermost one where workspaces are nested. New `findImportedWorkspace(specifier)`: the workspace that a package name, or a name with a subpath, names. `findWorkspace` also takes an absolute path.
  - New `getWorkspaceKind(workspace)` and `WorkspaceKind`: whether a workspace is a lib or an app, by the folder it is directly in. `getLibWorkspaces`, `getLibNodeTies`, `getWorkspaceEntryPoint`, `getMissingDependencyCommands` and `getChangesetStatus` decide by it. They went by `origin`, which is the name of the checkout folder for a workspace that lies in the repo root, so such a workspace counted as a lib in a checkout folder named `libs`.
  - New `LibBuiltFile`: the files of a built lib by what they are (`code`, `types`, `sourceMap`).
  - `getWorkspaceDirpaths` takes the repo root, leaves out a folder with no package.json, and gives its paths sorted. `getWorkspaces` is built on it.

  For `@bemoje/devkit`:

  - The tsup config that `create-libs-workspace` writes from the built-in template no longer has `dtsResolve`, which is no option of tsup.
  - `publish` reads NPM_TOKEN from the .env file with node's own parser: a line that starts with `export`, a comment after a value and spaces around the `=` are understood.

- 8c87e04: `Workspace` is a class: `Workspace.read(dirpath, root?)` (undefined for a package.json without a name) or `new Workspace({ path, root, packageJson })`. Getters read no file; `files()` and `sourceFiles()` read the disk at each call. Every path it gives is from the repo root; `root` is absolute, and `ws.absolute(path)` makes a path absolute.

  **Removed**, each replaced by a member:

  - `readWorkspace(dir, root)`: `Workspace.read(dir, root)`
  - `getWorkspaceKind(ws)`: `ws.kind`
  - `getWorkspaceSrcDirpath`, `getWorkspaceExamplesDirpath`, `getWorkspacePackageJsonPath`, `getWorkspaceBuildDirpath`, `getWorkspaceDistDirpath`, `getWorkspaceEntryPoint`: `ws.srcDir`, `ws.examplesDir`, `ws.packageJsonPath`, `ws.buildDir`, `ws.distDir`, `ws.entryPoint`
  - `ws.relativePath`: `ws.path` (it was absolute)
  - `getDevkitSettings(ws)`, `getLibPlatform(ws)`, `getAppBuildOptions(ws)`: `ws.devkitSettings`, `ws.platform`, `ws.buildOptions`
  - `getWorkspaceFiles(ws)`, `getWorkspaceSourceFiles(ws)`: `ws.files()`, `ws.sourceFiles()`, paths from the repo root

  New: `ws.isPrivate`; `TS_EXTENSIONS`, `JS_EXTENSIONS` and `braceOfExtnames`. `moveWorkspaceBuild` resolves with, and `getWorkspaceSrcDirpaths` returns, paths from the repo root.

- e4a4ef9: A TSDoc comment written on one line (`/** text */`) counts: `tsDocExtractAllComments` did not find it, so `getNamedExportTsDocSummary`, `checkLibsTsDoc` and `missing-tsdoc-files` reported the export as having no TSDoc. A plain `/* ... */` block before a TSDoc comment no longer shifts where that comment ends.

## 5.3.0

### Minor Changes

- 5ff342d: `build-lib` builds a lib as an ES module only: `lib/index.js`, its declaration file `lib/index.d.ts` and its source map `lib/index.js.map`, with no CommonJS files. The checks of the build change with it:
  - attw checks the packed package with its profile `esm-only`, so that `require()` resolving to an ES module is not counted a problem.
  - The built file is loaded by `import`, and by `require()` from CommonJS, as node 22.12 and later load an ES module. A lib that does not load with `require()`, such as one with top-level await, fails the build.
  - The published package.json declares `engines.node` with the range of the root package.json, and `changeset status` counts a change of the root's `engines` among what every build reads.

  `create-libs-workspace` writes a `tsup.config.mjs` that builds ESM only, without `cjsInterop`, `shims` and `noExternal` (which did nothing for a lib: every built file is the same without it), in the built-in template and in the template of `devkit.config.json`.

  A lib can import a type from one of node's own modules by its `node:` name (`import type { InspectOptions } from 'node:util'`): `build-lib` hands those names to tsup as external. The declaration build failed on such an import, since tsup only knows the names without `node:`.

- 0cc7c90: The finished builds and the coverage report are in one folder, `.dist` in the repo root:
  - `build-lib` and `build-app` still build and check in the workspace's `dist` folder. A build that passed every check is then moved to `.dist/libs/<dirname>` or `.dist/apps/<dirname>`; when Windows refuses the move because another program has a file open, it is tried again a few times before the build fails. The build of the version before is removed from `.dist` when a build starts, so a build that fails leaves nothing there that could pass for the new version; when it cannot be removed, the build fails with a message that names the folder. A build that failed stays in the workspace's `dist` folder, to be looked at.
  - A build is skipped as current when the build in `.dist` is one of the files as they are now.
  - `publish` publishes the build in `.dist`, and reads its version from there.
  - `clear-node-modules` removes `.dist`, and a `dist` folder that a failed build left in a workspace.
  - `build-readme` reads the coverage summary from the folder that `vitest.config.js` names for the report, as `missing-coverage-files` does. That is now `.dist/coverage` (it was `.coverage/html`).

- d5766c3: `clear-node-modules` takes `--dry-run`, which only lists what would be removed. It now also removes `.dist` (the finished builds and the coverage report), a `dist` folder that a failed build left in a lib or app, and the caches (`.cache`), next to the lock file and the `node_modules` folders of the repo and its workspaces. It no longer looks for `package-lock.json` files.

  `missing-coverage-files` now exits with 1 when a file is not covered in full, without `--check`: the option is on by default. `--no-check` only lists the files, as the command did before.

- 6fbd64a: New command `fix-all`: runs the fix commands one after the other, for every workspace: `fix-empty-files`, `fix-dash-chars`, `fix-workspace-imports`, `fix-index-ts` and `fix-missing-dependencies`. With `--yes` the two that ask before they change something do not ask.

  The `tsup.config.mjs` of a new lib has a comment line that names the type of its config.

- 02f1af7: `fix-index-ts` again keeps the `exports` of each lib's `package.json` up to date: `"."` for the index, and one entry for every other source file under its own name (`"./entriesOf": "./src/entriesOf.ts"`), so that a file can be imported by itself. A file that exports nothing gets an entry too, since the index leaves it out. The `package.json` is rewritten only when the entries differ.
- 3a316cb: New command `platform-check`: it checks the platform each lib declares in its package.json, `"devkit": { "platform": "node" }` or `"neutral"`, against what ties the lib to node, read from its source.
  - A lib is tied to node when a source file imports a node built-in (also as a type), when it imports a package from which a built-in is reached as a browser bundler resolves it, when its source does not typecheck without node's types (`process`, `Buffer`, `NodeJS.Timeout`), or when it imports from another lib that is tied to node.
  - It exits with 1 when a lib declared `neutral` is tied to node, with the files and the chain of imports that tie it, or when a declaration is not one of the two values.
  - A lib that declares nothing gets a warning and never fails the check: with what ties it to node, or that it can be declared `neutral`.

  `wow such-command` takes `--age` and `--friends` as optional again.

- 23e4133: devkit is the one command line of the repo:
  - New commands: `build-lib <workspaces...>` and `build-app <workspaces...>` build the selected workspaces, and `publish <workspaces...>` publishes their builds, from `.dist` in the repo root, with NPM_TOKEN (`--dry-run`). A workspace is selected by its directory name, its path, its package name or a glob over any of them (`'libs/*'`), also comma-separated. They run in the one devkit process, up to `--concurrency` at a time (10), with the workspace's name in front of each line, and end with a summary: built, skipped and why, failed; or published, already on npm, private, failed, not started. One build that fails does not stop the others. `publish` publishes a workspace after the selected ones it depends on, starts nothing new after a failure, and checks for pending version bumps once. `--force` builds even when dist is current; a private workspace is never built. An app is built as the `"devkit": { "build": { ... } }` field of its package.json says (`bundleDependencies`, `external`, `optionalImport`, `copy`), and a workspace needs no scripts.
  - `changeset status|rebundle|add|plan|version` is the changeset tool, and `ws`, `wsp` and `wss` run a yarn command in one or in the selected workspaces: every word after the command goes to yarn as it is, and they start without loading the rest of the command line.
  - It loads only the command it runs, so it starts faster. `build-app` loads tsup only when it runs, and says so where tsup is not installed.
  - `fix-dash-chars` leaves the dist folders alone: it wrote into built files and their source maps.
  - `changeset`: a lib no longer needs a changeset for a change in a lib it uses, which it no longer carries; `rebundle` is for the apps, which do carry them. A change to an examples or benchmark file is not counted, the root's devDependencies are among what every build reads, and what every build reads follows from what the build commands import.

- e6ca1bd: The package.json that a lib is published with exports the subpaths that the lib's own package.json exports.
  - `@bemoje/monorepo`: `createLibPublishedPackageJson` writes `exports` for the package itself and for each subpath in the `exports` of the lib's package.json, all to the one built file, where it wrote `.` and `./*`. A lib that declares no `exports` gets the package itself only. `getPackageJsonPublishedFields` gives `exports` among the fields of a lib, so `getChangesetStatus` counts a change of it as unreleased.
  - `@bemoje/devkit`: `build-lib` writes that package.json, and `changeset status` counts a change in a lib's `exports`. `build-lib` also fails when the built file sets the names of its functions and classes with `__name(...)` calls, which stop a bundler from leaving out what a program does not use. tsup writes them when `emitDecoratorMetadata` is on in the tsconfig, which the tsconfig of this repo no longer has.

### Patch Changes

- cb14044: `build-readme` looks for the coverage summary before it writes anything. When the summary was missing, it had already rewritten the README of some libs by the time it failed, and left them unformatted.
- 4e5e55c: `create-libs-workspace`:
  - It writes the files of a new lib from the templates in `devkit.config.json`. It wrote the built-in templates, whatever the config file said.
  - The package.json of a new lib has a `publishConfig` with the npm scope, next to `"private": true`. The lib is published once `"private"` is taken out, under that scope.

- 14e5e69: `create-workspace` writes a new lib the way the existing libs are set up: a `tsup.config.mjs` that bundles from the single entry `src/index.ts`, a `build` script that runs through `tsx`, and an `npmPublish` script that calls `scripts/npmPublish.sh`. Before, it wrote the older per-file build, which no lib uses any more.
- 3a0f0d4: `tsconfig-paths` is no longer a dependency of the workspace: nothing used it. The published package never listed it, so nothing changes for whoever installs `@bemoje/devkit`.
- bbfe78a: - `fix-missing-dependencies` runs each command once, and asks once. With workspaces in both `libs` and `apps` it ran the commands for the libs a second time. With `--add-to-staged` it also ran the path of a package.json as if it were a command, which failed. When nothing is missing it no longer asks whether to run the commands.
  - `fix-index-ts` takes the libs to be the workspaces in `libs`. It took every folder in `libs`, and failed on one without a package.json.
  - devkit loads only the functions of `@bemoje/monorepo` that a command uses, so it starts faster.
- 7f1d2ce: `fix-missing-dependencies` adds a lib of the repo that a lib imports to its `dependencies` (`workspace:^`), and moves it there from `devDependencies`: a lib no longer carries a copy of the libs it uses. An app still gets it as a devDependency, because it bundles it.
- e86fa8e: - `fix-missing-dependencies` checks every lib and every app when none is named: it named `apps/package-runner`, which does not exist, so `pkg-runner` and `linkedin-resume` were never checked.
  - `missing-tsdoc-files`: a summary is no longer cut at an `@` inside it, an export is no longer found by a longer name that starts with its own, and the comment `// @ignore missing-tsdoc-files` exempts only the exports of its own file, where it exempted nearly every export of every lib.
  - `build-readme`: each export links to its own file (`thisify` linked to `dethisify.ts`), a README without both markers is an error (the list went to its top), and the descriptions of the packages come from the installed ones, so it works offline.
  - `fix-index-ts --add-to-staged` stages nothing when nothing changed, and stages each file as an argument of its own.
  - `fix-empty-files` leaves node_modules and dist alone.
  - `clear-node-modules` installs everything again, as it says.
- 84bfbf6: - `create-libs-workspace` names a new lib in the npm scope that the libs of the repo have (`@bemoje/<name>`), not after the name of the repo's root package.json, and its package.json has no `publishConfig.scope`.
  - `list-import-statements` prints each import with the name of the lib's package.json.
- 14e5e69: `build-readme` no longer counts lines of code: the placeholder `<!-- LINES_OF_CODE_TABLE -->` in `docs/readmeTemplate.md` is not filled in any more. A template that still has it keeps it as a comment, which does not show in the rendered README.
- 0219a3a: - The published package lists `typescript` as a dependency, next to `dependency-cruiser`. Installed by itself (`npx @bemoje/devkit`), `fix-missing-dependencies` and the `list-imported-...` commands found no dependency in any TypeScript file: dependency-cruiser reads TypeScript only with the `typescript` package installed beside it.
  - `missing-tsdoc-files`, `build-readme`, `list-import-statements` and `list-lib-exports` read what the libs export from their source, with TypeScript. They loaded every lib to find out, which ran the code of each and took several times as long.
  - `list-lib-exports` prints the kind of each export (`[function]`, `[class]`, `[variable]`, `[enum]`, `[namespace]`) where it printed the value, and `list-import-statements` lists the libs by name.
- f7d3cc4: - `create-libs-workspace --dryRun` writes nothing: it wrote tsconfig.paths.json and all five files of the lib.
  - `fix-workspace-imports` replaces a package name as it is (a dot in it matched any character), and says how many imports it fixed.
  - `missing-coverage-files` names each file from the repo root also where the coverage summary has the drive letter in another case, reads the summary from the folder that vitest writes it to in the repo root, and fails by its exit code, without ending the process at once.
- e7256b4: devkit finds the repo by the package.json that has `workspaces`, from the directory it is started in and up:
  - Every command works from any directory inside the repo. The repo root was the directory devkit was started in (or, run from source, a folder named `mono`), so from anywhere else a command failed or found nothing.
  - Outside a repo, `--help` and `--version` work, and a command says that there is no repo and exits with 1. devkit failed at startup there.
  - devkit.config.json is written by `config` and `create-libs-workspace` only. Every run of any command rewrote it.
  - `config` opens the file with the `openFileInIDE` command of devkit.config.json. It ran the built-in `code {{filepath}}`, whatever the file said.

- 0fbce8c: The builds and `changeset status` count `tsup.config.base.mjs` in the repo root as something every build reads, next to the root tsconfig files: a change to it makes every lib's build stale, and the status lists it. It is for a repo where the `tsup.config.mjs` of each lib spreads one shared base.
- 6804cf8: It imports single files of the libs of this repo that it uses, not their index. Nothing changes in how it is used.

## 5.2.0

### Minor Changes

- 3dfecf8: The dependencies are upgraded to their latest versions, and the package is built with tsup, as the libraries are. What the command does is unchanged.
  - `@bemoje/devkit` and `linkedin-resume` now need Node 22.12 or newer: `execa` 10, `commander` 15 and `puppeteer` 25 do.
  - `linkedin-resume` and `pkg-runner` no longer install `esbuild`, and `pkg-runner` no longer installs `upath`: they were listed as dependencies but only used to build the package. `ansi-colors` is now part of the bundle of `linkedin-resume`, not installed next to it.

## 5.1.6

### Patch Changes

- 57dc2d8: The `tsup.config.mjs` that the template of a new lib writes imports `scripts/parseBarrelExportIndexFile.ts`: the helper is a TypeScript file now, where it was `parseBarrelExportIndexFile.mjs`.

## 5.1.5

### Patch Changes

- 551acf1: `build-readme` now also formats the `README.md` of every app, and no longer prints the output of the formatter.
- 551acf1: The package now includes a source map, and the command turns source maps on when it starts: the stack trace of an error names the line in the TypeScript source.

## 5.1.4

### Patch Changes

- 2b436e2: formatting

## 5.1.3

### Patch Changes

- ebad3dd: Use local workspace map dep

## 5.1.2

### Patch Changes

- Build pipeline performance

## 5.1.1

### Patch Changes

- fix build pipeline

## 5.0.0

### Major Changes

- e3937a4: This is the initial major release batch for the @bemoje/mono workspace.
  - **Build & CI Overhaul:** Introduced hash-based build caching, updated Turbo configurations, integrated Publint / @arethetypeswrong/cli into the build pipeline, and refined test-coverage workflows.
  - **CLI Framework:** Major refactoring of `@mono/cli` providing unified API, robust hooks, validation, and subcommands. Updated `devkit` inner CLI to utilize the new toolset.
  - **Utilities & Libraries Update:** Migrated several utilities to `es-toolkit`, expanded typescript utilities (`AllKeys`, `CommonKeys`), added new async dependency queues, and expanded `@mono/monorepo` functionality.
  - **Code Quality:** Enforced stricter ESLint configurations, introduced `eslint-plugin-unicorn`, configured import splitting rules, and added pre-commit hooks via `lint-staged`.
  - **Apps:** Major updates to `linkedin-resume` introducing Markdown resume generation formats and interactive login flows. Implemented interactive clack prompts in `pkg-runner`.
