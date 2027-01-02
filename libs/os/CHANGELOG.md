# @bemoje/os

## 4.0.1

### Patch Changes

- 1c0b0e9: No longer depends on `fs-extra`: `node:fs` is used, so loading the package loads less.
- Updated dependencies [b188490]
- Updated dependencies [d12cbf1]
  - @bemoje/run@0.3.1

## 4.0.0

### Major Changes

- cb17ee3: `openInDefaultBrowserCommand` gives a command that works: `open` on macOS, `start "" <browser>` on Windows. The URL is quoted so that the shell runs and expands nothing in it. On Windows a program in the current directory that is named as the browser is not started in its place.

  Only `http:` and `https:` URLs are accepted now, and anything else throws: another scheme, a path, an empty string. The command holds the URL in its normalized form: `https://example.com` becomes `https://example.com/`.

### Patch Changes

- 5b6cded: The TSDoc names no other code and holds no `@param`: what is said about a parameter is on the parameter. No behaviour changes.
- ee0f802: The TSDoc no longer holds an example where the use is obvious. No behaviour changes.
- 4324073: Each subpath of the package is a file of its own, where every one was the whole package in one file. A bundler that is given one function now takes that function and what it uses: from `@bemoje/iter`, esbuild takes 0.9 KB for `toObject`, minified, where it took the whole package, 11 KB. In node, an import of a subpath loads only the files it needs.

  - An import of the package itself (`@bemoje/iter`) loads every one of those files, so in node it takes longer than it did, about 0.4 ms a file on Windows: 30 ms in place of 3 ms for `@bemoje/iter`, 27 in place of 14 for `@bemoje/is`. An import of a subpath takes 3 to 5 ms for either. Where start time counts, import the subpaths.
  - Code and state that functions share still load once, whichever way they are imported.
  - A subpath exports only its own name: `import { filter } from '@bemoje/iter/map'`, which worked, now fails. Import each name from its own subpath, or from the package.
  - The README lists the types of the package too.

- cee97c6: The README is corrected where it did not match the package.
- e0b8fea: An error that comes from a bug is thrown, where it was taken for "nothing there" and passed over in silence: in `findPackageManagerOfDirectory` of run, `isLinuxProgramInstalled` of os, `config history` of cli-config, and the reading of the config, the index lock and the files searched of bfind. A file that is missing, locked or not valid is handled as before.
- Updated dependencies [5b6cded]
- Updated dependencies [ee0f802]
- Updated dependencies [f82b6ea]
- Updated dependencies [247df60]
- Updated dependencies [4324073]
- Updated dependencies [6f96d2d]
- Updated dependencies [cee97c6]
- Updated dependencies [7e826e8]
- Updated dependencies [3ee82cb]
- Updated dependencies [c7d23a9]
- Updated dependencies [edf1e58]
- Updated dependencies [0bf7a98]
- Updated dependencies [e0b8fea]
  - @bemoje/fn@4.0.0
  - @bemoje/run@0.3.0

## 3.0.4

### Patch Changes

- 46039c1: The README marks the exports list as generated and overwritten.
- Updated dependencies [c74c721]
- Updated dependencies [46039c1]
  - @bemoje/run@0.2.2

## 3.0.3

### Patch Changes

- 514b6b6: es-toolkit's functions are imported each by its own path, not from the package root, which loads all of it: bfind starts about 35 ms sooner.
- 4b61d60: `defaultOpenInEditorCommand` gives `open -t` on macOS without VS Code, which opens the file in the default text editor: `open vi` took `vi` for a file.

## 3.0.2

### Patch Changes

- Updated dependencies [9ea5191]
- Updated dependencies [291db1a]
  - @bemoje/run@0.2.0

## 3.0.1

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

- Updated dependencies [5583518]
  - @bemoje/run@0.1.0

## 3.0.0

### Major Changes

- 5ff342d: The package is an ES module only. The CommonJS build is gone: there is no `lib/index.cjs`, `lib/index.cjs.map` or `lib/index.d.cts` any more, and the `module` field is gone, since `main` now points to the ES module, `lib/index.js`. The package holds `lib/index.js`, its declaration file `lib/index.d.ts` and its source map `lib/index.js.map`.

  - `import` works as before, of the package and of a subpath (`@bemoje/<name>/<function>`).
  - `require()` still works on node 22.12 and later, where node loads an ES module with `require()`. On an older node, `require()` of the package fails: use `import()` there.
  - TypeScript finds the types under `"module": "nodenext"` and `"moduleResolution": "bundler"`. Under `nodenext`, a CommonJS file gets them with TypeScript 5.8 and later, the first to know that `require()` loads an ES module.
  - The package.json declares `"engines": { "node": ">=24" }`, the versions of node it is built and tested with.

- e6ca1bd: The package exports its subpaths by name, and a bundler can now leave out what a program does not use.

  - `exports` names the package itself and one subpath for each file of the lib (`@bemoje/<name>/<function>`), where it had `./*`, which took any subpath. A subpath that names no file of the lib no longer resolves: import from the package itself, or from the subpath of the file. An editor now suggests the subpaths.
  - Every subpath is still the whole package, which is built into one file. What a program gets of it is up to its bundler, and that works now: the built file no longer sets the name of each function and class with a call, which no bundler could remove. A program that imported one function got about 90% of the lib, with esbuild and with rollup. Now it gets that function and what it uses: a few percent of a lib of plain functions (`@bemoje/array`, `@bemoje/iter`, `@bemoje/object`, `@bemoje/string`). A lib that sets up its classes when it loads (`@bemoje/cli`, `@bemoje/decorators`, `@bemoje/map`, `@bemoje/terminal`) is still kept nearly whole.

### Patch Changes

- 84bfbf6: Built from a repo where the package has the name it is published under. Nothing changes in the published package.
- e86fa8e: The list of exports in the README is whole: a summary with a parenthesis or an `@` in it is no longer cut short, and each export is described from its own file.

## 2.1.2

### Patch Changes

- 3dfecf8: Internal refactoring only, for the rules of a newer `eslint-plugin-unicorn`: an `if`/`else` that only picks one of two values is written as a conditional expression. No change in behaviour or in the API.
- 3dfecf8: The dependencies are upgraded to their latest versions; where the package uses `upath`, that is now version 3. No change in behaviour or in the API.

## 2.1.1

### Patch Changes

- 551acf1: The package now includes source maps (`index.js.map` and `index.cjs.map`) that hold the TypeScript source. A debugger shows that source, and with `node --enable-source-maps` the stack trace of an error names the line in it.

## 2.1.0

### Minor Changes

- a3d0340: - Improved esm and cjs interop compatibility.
  - Pruned dependencies for better stability and performance.

### Patch Changes

- fix build pipeline

## 2.0.0

### Major Changes

- e3937a4: This is the initial major release batch for the @bemoje/mono workspace.
  - **Build & CI Overhaul:** Introduced hash-based build caching, updated Turbo configurations, integrated Publint / @arethetypeswrong/cli into the build pipeline, and refined test-coverage workflows.
  - **CLI Framework:** Major refactoring of `@mono/cli` providing unified API, robust hooks, validation, and subcommands. Updated `devkit` inner CLI to utilize the new toolset.
  - **Utilities & Libraries Update:** Migrated several utilities to `es-toolkit`, expanded typescript utilities (`AllKeys`, `CommonKeys`), added new async dependency queues, and expanded `@mono/monorepo` functionality.
  - **Code Quality:** Enforced stricter ESLint configurations, introduced `eslint-plugin-unicorn`, configured import splitting rules, and added pre-commit hooks via `lint-staged`.
  - **Apps:** Major updates to `linkedin-resume` introducing Markdown resume generation formats and interactive login flows. Implemented interactive clack prompts in `pkg-runner`.
