# @bemoje/run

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
