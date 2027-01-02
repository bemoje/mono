# pkg-runner

## 1.1.15

### Patch Changes

- d12cbf1: Rebuilt with the current versions of the libraries that are bundled into it.

## 1.1.14

### Patch Changes

- 2124b90: No color where `NO_COLOR` is set and not empty.
- 856dad0: Output to a pipe or a file has no color. `FORCE_COLOR=1` keeps it, also where `NO_COLOR` is set.
- 4060db1: Every argument reaches the script unchanged: npm no longer takes a flag such as `--watch` as its own, yarn classic no longer drops what is before a `--`, and empty arguments and leading or trailing spaces are kept. A script named like a command of `yarn` or `pnpm`, such as `config`, is run as a script.

  The scripts selected before a cancelled search stay selected whatever their names hold, and why a restart failed is shown.

- cee97c6: The README is corrected where it did not match the package.
- 7e826e8: Rebuilt with the current versions of the libraries that are bundled into it.

## 1.1.13

### Patch Changes

- 415f7e9: Rebuilt with the current versions of the libraries that are bundled into it.

## 1.1.12

### Patch Changes

- 5eb7cbc: Rebuilt with the current versions of the libraries that are bundled into it.

## 1.1.11

### Patch Changes

- c74c721: Rebuilt with the current versions of the libraries that are bundled into it.

## 1.1.10

### Patch Changes

- e02daab: The source is formatted anew, by the new ESLint config: arrow functions have a body in braces. Nothing changes in what the package does.

## 1.1.9

### Patch Changes

- 1b86506: `isCancel` of `@bemoje/prompt` tells whether a prompt of it was cancelled. bfind and pkg-runner ask it: Ctrl+C in their prompt was not taken for a cancel where clack was loaded twice, as when they run from source in a folder whose drive letter is lower case.
- 3c88b32: Rebuilt with the current versions of the libraries that are bundled into it.

## 1.1.8

### Patch Changes

- 8fe8fe7: Rebuilt with the current versions of the libraries that are bundled into it.

## 1.1.7

### Patch Changes

- aaf7bc5: The prompt comes from `@bemoje/prompt`. Nothing changes in use.

## 1.1.6

### Patch Changes

- f99d7c7: For `@bemoje/node`:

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

## 1.1.5

### Patch Changes

- 6804cf8: It imports single files of the libs of this repo that it uses, not their index. Nothing changes in how it is used.
- 84bfbf6: Built from a repo where the package has the name it is published under. Nothing changes in the published package.

## 1.1.4

### Patch Changes

- 3dfecf8: The dependencies are upgraded to their latest versions, and the package is built with tsup, as the libraries are. What the command does is unchanged.

  - `@bemoje/devkit` and `linkedin-resume` now need Node 22.12 or newer: `execa` 10, `commander` 15 and `puppeteer` 25 do.
  - `linkedin-resume` and `pkg-runner` no longer install `esbuild`, and `pkg-runner` no longer installs `upath`: they were listed as dependencies but only used to build the package. `ansi-colors` is now part of the bundle of `linkedin-resume`, not installed next to it.

## 1.1.3

### Patch Changes

- 551acf1: The package now includes a source map, and the command turns source maps on when it starts: the stack trace of an error names the line in the TypeScript source.

## 1.1.2

### Patch Changes

- fix build pipeline

## 1.0.0

### Major Changes

- e3937a4: This is the initial major release batch for the @bemoje/mono workspace.
  - **Build & CI Overhaul:** Introduced hash-based build caching, updated Turbo configurations, integrated Publint / @arethetypeswrong/cli into the build pipeline, and refined test-coverage workflows.
  - **CLI Framework:** Major refactoring of `@mono/cli` providing unified API, robust hooks, validation, and subcommands. Updated `devkit` inner CLI to utilize the new toolset.
  - **Utilities & Libraries Update:** Migrated several utilities to `es-toolkit`, expanded typescript utilities (`AllKeys`, `CommonKeys`), added new async dependency queues, and expanded `@mono/monorepo` functionality.
  - **Code Quality:** Enforced stricter ESLint configurations, introduced `eslint-plugin-unicorn`, configured import splitting rules, and added pre-commit hooks via `lint-staged`.
  - **Apps:** Major updates to `linkedin-resume` introducing Markdown resume generation formats and interactive login flows. Implemented interactive clack prompts in `pkg-runner`.
