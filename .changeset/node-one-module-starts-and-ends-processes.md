---
'@bemoje/node': major
'@bemoje/os': patch
'@bemoje/terminal': patch
'pkg-runner': patch
'linkedin-resume': patch
---

For `@bemoje/node`:

- **The lib no longer starts processes.** Removed: `execute`, `execOutput`, `shellSpawnProgram`, `spawnChildProcess`, `spawnNodeProcess` and `startPowerShellScript`. Use `runProgram` and `runProgramSync` of the new `@bemoje/run`, with the arguments as a list instead of a command line.

For `@bemoje/os`:

- `winExplorerOpenDirectory` resolves when Explorer has been started (it never did), and opens the folder that a path with forward slashes names.
- `isLinuxProgramInstalled` no longer hands the name to a shell, which a name with shell syntax could misuse.
- `getDefaultBrowserWindows` reads the registry without a shell, and throws the `ExecaSyncError` of `@bemoje/run` when reg fails.

For `@bemoje/terminal`:

- `clearTerminal` works on every system: it writes the escape sequences that clear a terminal, where it started `cls`, which only Windows has. It writes nothing when the output is not a terminal.

For `pkg-runner`:

- A script that fails gives its own exit code, where every failure gave 1, and an argument with a space reaches the script as one argument.

For `linkedin-resume`:

- The config file opens in the editor also when its path has a space in it.
