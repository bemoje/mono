---
'@bemoje/monorepo': major
'@bemoje/devkit': minor
---

devkit and `@bemoje/monorepo` start every process through the functions of the new `@bemoje/run`, by what is to be started and not by which package manager the repo uses.

- New `runInstall({ frozen?, ...options })` in `@bemoje/monorepo`: installs by the package manager of the repo. Its options, result and error are those of `runYarn` of `@bemoje/run`.
- `getPackageManager(dirpath?)` gives the package manager of a repo (yarn, pnpm or npm), from the `packageManager` field of the root package.json, then from the lock file, and how it does each thing (`PackageManager`: `install`, `add`, `remove`, `inWorkspace`, `inWorkspaces`, `clearCache`, `lockfile`, `workspaceRange`).
- `repo.config.ts` has a `programs` section: for each program devkit starts by name, how it is started (`{ run: 'program' | 'bin' | 'package' | 'ts', ... }`). devkit has a built-in way for each (`BuiltInRepoPrograms`: npm, prettier, tsup, changeset, publint, attw, editor), so a repo declares only what differs. `runRepoProgram(name, args?, options?)` starts one, with the options, result and error of `runPkgScript` of `@bemoje/run`, and `getRepoPrograms` gives the table. A wrong entry is a problem and the built-in way is used.
- Removed from `@bemoje/monorepo`: `runChild`, `ChildResult`, `RunChildOptions`, `runYarn`, `getYarnCommand`, `getWorkspacesForeachArgs`, `DevkitCommandTemplates` and `findPackageBin`. Use `@bemoje/run`: `runPkgScript` for a script of the package.json, `runNpmBin` for the bin of an installed package, `runDlx` for a package that is not installed, `runYarn` for yarn itself. `getMissingDependencyCommands(workspace, imports, packageManager)` takes the package manager and returns each command as the package manager and its arguments (`ProgramCall`), which `RUN_FUNCTION_OF_PACKAGE_MANAGER[packageManager]` starts.
- devkit: `dk config` opens the file with `programs.editor` (the `commands` template of `devkit.templates` is gone, and says so when it is still there). `dk ws`, `dk wsp` and `dk wss` work with yarn, pnpm and npm. `dk repo` shows the programs, also with `--json`. `create-libs-workspace` installs once, in the root.
