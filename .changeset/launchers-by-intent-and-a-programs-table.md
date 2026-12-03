---
'@bemoje/monorepo': major
'@bemoje/devkit': minor
---

devkit and `@bemoje/monorepo` start every process through the engine of `@bemoje/node`, by what is to be started and not by which package manager the repo uses.

- New launchers in `@bemoje/monorepo`: `runScript(name, args?, options?)` for a script of the package.json, `runBin(packageName, args?, options?)` for the binary of an installed package (with node when it is a node script, as the program itself when it is not), `runPackage(spec, args?, options?)` for a package that is not installed, and `runInstall({ frozen? })`. Each resolves with the `ProgramResult` of `runProgram`.
- `getPackageManager(dirpath?)` gives the package manager of a repo (yarn, pnpm or npm), from the `packageManager` field of the root package.json, then from the lock file, and how it does each thing (`PackageManager`: `script`, `package`, `install`, `add`, `remove`, `inWorkspace`, `inWorkspaces`, `clearCache`, `lockfile`, `workspaceRange`).
- `repo.config.ts` has a `programs` section: for each program devkit starts by name, which launcher starts it (`{ run: 'program' | 'bin' | 'package' | 'ts', ... }`). devkit has a built-in way for each (`BuiltInRepoPrograms`: npm, prettier, tsup, changeset, publint, attw, editor), so a repo declares only what differs. `runRepoProgram(name, args?, options?)` starts one, and `getRepoPrograms` gives the table. A wrong entry is a problem and the built-in way is used.
- Removed from `@bemoje/monorepo`: `runChild`, `ChildResult`, `RunChildOptions`, `runYarn`, `getYarnCommand`, `getWorkspacesForeachArgs` and `DevkitCommandTemplates`. Use `runProgram` of `@bemoje/node` and the launchers above. `getMissingDependencyCommands(workspace, imports, packageManager)` takes the package manager and returns each command as a program and its arguments (`ProgramCall`).
- devkit: `dk config` opens the file with `programs.editor` (the `commands` template of `devkit.templates` is gone, and says so when it is still there). `dk ws`, `dk wsp` and `dk wss` work with yarn, pnpm and npm. `dk repo` shows the programs, also with `--json`. `create-libs-workspace` installs once, in the root.
