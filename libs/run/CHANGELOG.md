# @bemoje/run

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
