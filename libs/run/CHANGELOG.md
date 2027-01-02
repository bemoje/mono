# @bemoje/run

## 0.3.1

### Patch Changes

- b188490: On Windows, the exit of a process no longer fails when the status file of the job helper cannot be removed, as when the helper still writes it.
- d12cbf1: On Windows, stopping Git's bash or sh now ends what it started on a busy machine too: its first run waits for the job helper until it is ready, at most 20 s (before: 2 s), and no longer when the helper ends or does not start.

## 0.3.0

### Minor Changes

- c7d23a9: Breaking: `findPackageManagerOfFolder` is now `findPackageManagerOfDirectory`, and its subpath `@bemoje/run/findPackageManagerOfDirectory`. The old name and subpath are gone, with no alias.
- edf1e58: New: `ProgramNotFoundError`, what a function of run throws when the program is not there. The message is the same.

### Patch Changes

- 5b6cded: The TSDoc names no other code and holds no `@param`: what is said about a parameter is on the parameter. No behaviour changes.
- ee0f802: The examples in the TSDoc are written from files that are run before each release, so they work as shown. One whose use is obvious is gone. No behaviour changes.
- 4324073: Each subpath of the package is a file of its own, where every one was the whole package in one file. A bundler that is given one function now takes that function and what it uses: from `@bemoje/iter`, esbuild takes 0.9 KB for `toObject`, minified, where it took the whole package, 11 KB. In node, an import of a subpath loads only the files it needs.

  - An import of the package itself (`@bemoje/iter`) loads every one of those files, so in node it takes longer than it did, about 0.4 ms a file on Windows: 30 ms in place of 3 ms for `@bemoje/iter`, 27 in place of 14 for `@bemoje/is`. An import of a subpath takes 3 to 5 ms for either. Where start time counts, import the subpaths.
  - Code and state that functions share still load once, whichever way they are imported.
  - A subpath exports only its own name: `import { filter } from '@bemoje/iter/map'`, which worked, now fails. Import each name from its own subpath, or from the package.
  - The README lists the types of the package too.

- cee97c6: The README is corrected where it did not match the package.
- 7e826e8: The README and the TSDoc of the options say what ends with this process on Windows: with `cleanup: false` also a daemon that the child started, and that `killDescendants: false` lets it live.
- 3ee82cb: The package now depends on `@bemoje/iter`.
- e0b8fea: An error that comes from a bug is thrown, where it was taken for "nothing there" and passed over in silence: in `findPackageManagerOfDirectory` of run, `isLinuxProgramInstalled` of os, `config history` of cli-config, and the reading of the config, the index lock and the files searched of bfind. A file that is missing, locked or not valid is handled as before.
- Updated dependencies [5b6cded]
- Updated dependencies [ee0f802]
- Updated dependencies [f82b6ea]
- Updated dependencies [247df60]
- Updated dependencies [e1acfdb]
- Updated dependencies [4324073]
- Updated dependencies [6f96d2d]
- Updated dependencies [cee97c6]
- Updated dependencies [0bf7a98]
  - @bemoje/fn@4.0.0
  - @bemoje/iter@7.0.0

## 0.2.4

### Patch Changes

- 415f7e9: On Windows a child in the background, or `detached`, opens no window for what it starts, such as the program of a `.cmd` file: it has a hidden console, which it shares with them. A node process holds it, whose `pid` the subprocess tells.
- dc10f72: On Windows a GUI program shows its window, however it is started: it was hidden, as every child is, and one that is waited for could wait forever. `windowsHide` still decides when it is given. In the background no node process holds it: `pid` is its own.
- f7869fa: On Windows a `timeout`, `cancelSignal` or `kill()` ends everything that Git's bash or sh started, also when the thread was busy right after the start. Some of it could be left running, and the run then never settled.

## 0.2.3

### Patch Changes

- 5eb7cbc: The temporary file the Windows job helper reports its status in is named by a random UUID, so it cannot be guessed or shared by two helpers.

## 0.2.2

### Patch Changes

- c74c721: Internal files export by name and not as a default export. No API changed: the index and the `exports` are as they were.
- 46039c1: The README marks the exports list as generated and overwritten.

## 0.2.1

### Patch Changes

- e02daab: The source is formatted anew, by the new ESLint config: arrow functions have a body in braces. Nothing changes in what the package does.

## 0.2.0

### Minor Changes

- 9ea5191: `background: true` starts a child that goes on when this process ends, and that it does not wait for: detached, unref'd, not ended with it, not rejecting. A `{ file }` for its output is written by the child itself. An option a function does not take is struck out where an editor lists the options, and `runSelf` takes no `nodePath`.
- 291db1a: `runSelf(args, options)` and `runSelfSync` start the program of this process again, with other arguments: the same node, its flags (`process.execArgv`, such as the loader of tsx) and the same script. For a CLI that runs one of its commands as a child, with `detached: true` one that goes on when it ends.

## 0.1.1

### Patch Changes

- bd2d0df: The options for a hidden child that shares the console on Windows have types TypeScript can check again. What the function does is unchanged.

## 0.1.0

### Minor Changes

- 5583518: First release. One function for each thing to start, each with a `Sync` twin and the options, subprocess, result and error of execa:

  - `runProgram`: a program by its name on the PATH or a path.
  - `runFile`: a file, by its extension or its shebang.
  - `runNpmBin`: the bin of an installed package. `runDlx`: a package that is not installed.
  - `runPkgScript`: a script of the package.json, by the package manager of the repo.
  - `runNpm`, `runYarn`, `runPnpm`: the package manager itself.
  - `runBashCommand`, `runShCommand`, `runPwshCommand`, `runNodeCommand`, `runCmdCommand`: code.

  Each has its own options type (`RunProgramOptions`, `RunFileOptions`, ...), so an option that is wrong for what is started does not compile. Arguments are never escaped by hand, no window opens, ending the child ends every process it started, `ctrlC` says who gets Ctrl+C, and `onLine` is told each line as it comes.
