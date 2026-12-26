# linkedin-resume

## 1.2.11

### Patch Changes

- 415f7e9: Rebuilt with the current versions of the libraries that are bundled into it.

## 1.2.10

### Patch Changes

- 60eb7ed: Rebuilt with the current versions of the libraries that are bundled into it.

## 1.2.9

### Patch Changes

- 6c9e66a: It runs on puppeteer 26, which downloads a newer Chrome (159) the next time it is installed. Scraping and the PDF are unchanged.
- de7685f: Rebuilt with the current versions of the libraries that are bundled into it.

## 1.2.8

### Patch Changes

- 61ea7d5: Rebuilt with the current versions of the libraries that are bundled into it.

## 1.2.7

### Patch Changes

- 7c3350e: A failed login throws an Error: any other thrown value is its `cause`.
- c74c721: Rebuilt with the current versions of the libraries that are bundled into it.

## 1.2.6

### Patch Changes

- e02daab: The source is formatted anew, by the new ESLint config: arrow functions have a body in braces. Nothing changes in what the package does.

## 1.2.5

### Patch Changes

- 39a003c: The config file names its JSON Schema, saved beside it, so an editor such as VS Code describes, completes and checks the settings.
- 514b6b6: es-toolkit's functions are imported each by its own path, not from the package root, which loads all of it: bfind starts about 35 ms sooner.

## 1.2.4

### Patch Changes

- a817773: Rebuilt with the current versions of the libraries that are bundled into it.

## 1.2.3

### Patch Changes

- 1785941: A config file that is not valid JSON gives an error that names the file, where it was saved over with the defaults.

## 1.2.2

### Patch Changes

- ae2e48d: `--version` and the description are built into the bundle, and no longer read from a package.json that is looked up from the path the command was started by.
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

## 1.2.1

### Patch Changes

- 6804cf8: It imports single files of the libs of this repo that it uses, not their index. Nothing changes in how it is used.
- 17282fc: Rebuilt with the current versions of the libraries that are bundled into it.

## 1.2.0

### Minor Changes

- 3dfecf8: The dependencies are upgraded to their latest versions, and the package is built with tsup, as the libraries are. What the command does is unchanged.

  - `@bemoje/devkit` and `linkedin-resume` now need Node 22.12 or newer: `execa` 10, `commander` 15 and `puppeteer` 25 do.
  - `linkedin-resume` and `pkg-runner` no longer install `esbuild`, and `pkg-runner` no longer installs `upath`: they were listed as dependencies but only used to build the package. `ansi-colors` is now part of the bundle of `linkedin-resume`, not installed next to it.

## 1.1.2

### Patch Changes

- 551acf1: The package now includes a source map, and the command turns source maps on when it starts: the stack trace of an error names the line in the TypeScript source.

## 1.1.1

### Patch Changes

- Rebuilt with the current versions of the libraries that are bundled into it.
- Build pipeline performance

## 1.1.0

### Minor Changes

- a3d0340: - Improved esm and cjs interop compatibility.
  - Pruned dependencies for better stability and performance.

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
