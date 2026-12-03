---
'@bemoje/node': major
'@bemoje/os': patch
'@bemoje/terminal': patch
'@bemoje/tscode': patch
'pkg-runner': patch
'linkedin-resume': patch
---

For `@bemoje/node`:

- **One module starts and ends child processes.** New `runProgram(program, args, options)`: a program with its arguments, never a shell, the same on every system. It resolves with the exit code and what was written (`ProgramResult`: `exitCode`, `stdout`, `stderr`, `output` in the order it came, `canceled`, `timedOut`, `endedBySignal`). An exit code that is not 0 is a result, unless `throwOnFailure` is set, which throws a `ProgramError` with what the program wrote. Its options are `cwd`, `env` (added to the environment of this process), `stdio` (`pipe`, `inherit`, `ignore`), `input`, `onLine`, `signal`, `timeoutMs`, `graceMs`, `detached` and `throwOnFailure`.
- **Ending a program ends every process it started,** by `signal`, by `timeoutMs`, or when this process ends: it is asked to end where the system can ask, and forced after `graceMs`. No process it starts opens a window.
- New `runProgramSync` for a function that cannot wait, `runNode(file, args, options)` for a JavaScript file or the bin of a package, `runTs(file, args, options)` for a TypeScript file (with tsx), and `runGit(args, options)` and `runGitSync`, which give git's output trimmed and throw with what git wrote when it fails.
- **Removed:** `execute`, `execOutput`, `shellSpawnProgram`, `spawnChildProcess`, `spawnNodeProcess` and `startPowerShellScript`. `runProgram` and `runProgramSync` take their place, with the arguments as a list instead of a command line.

For `@bemoje/os`:

- `winExplorerOpenDirectory` resolves when Explorer has been started (it never did), and opens the folder that a path with forward slashes names.
- `isLinuxProgramInstalled` no longer hands the name to a shell, which a name with shell syntax could misuse.
- `getDefaultBrowserWindows` reads the registry without a shell.

For `@bemoje/terminal`:

- `clearTerminal` works on every system: it writes the escape sequences that clear a terminal, where it started `cls`, which only Windows has. It writes nothing when the output is not a terminal.

For `@bemoje/tscode`:

- `tsLintFilepath` lints a file whose path has a space in it, and an empty path no longer lints everything.

For `pkg-runner`:

- A script that fails gives its own exit code, where every failure gave 1, and an argument with a space reaches the script as one argument.

For `linkedin-resume`:

- The config file opens in the editor also when its path has a space in it.
