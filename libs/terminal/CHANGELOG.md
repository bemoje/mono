# @bemoje/terminal

## 3.1.4

### Patch Changes

- 5b6cded: The TSDoc names no other code and holds no `@param`: what is said about a parameter is on the parameter. No behaviour changes.
- 4324073: Each subpath of the package is a file of its own, where every one was the whole package in one file. A bundler that is given one function now takes that function and what it uses: from `@bemoje/iter`, esbuild takes 0.9 KB for `toObject`, minified, where it took the whole package, 11 KB. In node, an import of a subpath loads only the files it needs.

  - An import of the package itself (`@bemoje/iter`) loads every one of those files, so in node it takes longer than it did, about 0.4 ms a file on Windows: 30 ms in place of 3 ms for `@bemoje/iter`, 27 in place of 14 for `@bemoje/is`. An import of a subpath takes 3 to 5 ms for either. Where start time counts, import the subpaths.
  - Code and state that functions share still load once, whichever way they are imported.
  - A subpath exports only its own name: `import { filter } from '@bemoje/iter/map'`, which worked, now fails. Import each name from its own subpath, or from the package.
  - The README lists the types of the package too.

- cee97c6: The README is corrected where it did not match the package.
- e0b8fea: A readonly array or record can be handed to the functions and methods that only read it, with no cast: among them `writeExcelFile`, `ensureThat`, `argvHasHelpFlag`, `formatTableForTerminal`, `hasBasename`, `hasExtname`, and the item lists of `Help`.

  `Help.styleAncestorPath` of cli leaves the array it is given as it was, where it took its last part off.

- Updated dependencies [5b6cded]
- Updated dependencies [e1acfdb]
- Updated dependencies [fb88648]
- Updated dependencies [ee0f802]
- Updated dependencies [e3625de]
- Updated dependencies [4324073]
- Updated dependencies [cee97c6]
  - @bemoje/decorators@4.0.0
  - @bemoje/number@4.1.0

## 3.1.3

### Patch Changes

- c8f2414: `confirmPrompt` rejects when stdin ends before an answer, as with no terminal (`< /dev/null`), where it waited for ever and the process ended with exit code 0.

## 3.1.2

### Patch Changes

- 46039c1: The README marks the exports list as generated and overwritten.
- Updated dependencies [0857881]
- Updated dependencies [c74c721]
- Updated dependencies [46039c1]
  - @bemoje/decorators@3.0.3
  - @bemoje/number@4.0.4

## 3.1.1

### Patch Changes

- e02daab: The source is formatted anew, by the new ESLint config: arrow functions have a body in braces. Nothing changes in what the package does.
- Updated dependencies [e02daab]
  - @bemoje/decorators@3.0.2
  - @bemoje/number@4.0.3

## 3.1.0

### Minor Changes

- 7992897: Every export of the package is declared in a file of its own, named as the export: a value in `src/<name>.ts`, a type in `src/types/<Name>.ts`. The index exports each one by name, and what the package exports is the same as before.

  For the packages with a minor bump (`fn`, `fs`, `object`, `regex`, `table`, `template`, `terminal`), the types that were declared beside a function are now importable by a subpath of their own, as every export is: `import type { FunctionSpyOptions } from '@bemoje/fn/FunctionSpyOptions'`.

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

- Updated dependencies [7992897]
  - @bemoje/decorators@3.0.1
  - @bemoje/number@4.0.1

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

### Minor Changes

- 9b28b4a: The two parts of `@bemoje/table` that need node have moved, and the lib now also loads in a browser.

  - `TableFormatter`, which formats a table for a terminal, is in `@bemoje/terminal`: import it from `@bemoje/terminal/TableFormatter`. `@bemoje/table` no longer exports it.
  - `getHeadersFromCsvFile`, which reads a file, is in `@bemoje/fs`: import it from `@bemoje/fs/getHeadersFromCsvFile`. `@bemoje/table` no longer exports it.
  - `@bemoje/table` keeps `formatAsStringTable`, `objectsToTable`, `iterateTableArrayAsObjects` and `parseCsvHeaderLine`, and depends only on `@bemoje/string`.
  - `@bemoje/profiler` takes `TableFormatter` from `@bemoje/terminal`. What it prints is unchanged.

### Patch Changes

- 84bfbf6: Built from a repo where the package has the name it is published under. Nothing changes in the published package.
- 84bfbf6: The examples in the README import from the name the package is installed under (`@bemoje/...`), where they named the repo's own name for it.
- Updated dependencies [6804cf8]
- Updated dependencies [7f1d2ce]
- Updated dependencies [5ff342d]
- Updated dependencies [6fbd64a]
- Updated dependencies [e6ca1bd]
- Updated dependencies [0845d4f]
- Updated dependencies [84bfbf6]
- Updated dependencies [17282fc]
  - @bemoje/decorators@3.0.0
  - @bemoje/number@4.0.0

## 2.0.2

### Patch Changes

- 551acf1: The package now includes source maps (`index.js.map` and `index.cjs.map`) that hold the TypeScript source. A debugger shows that source, and with `node --enable-source-maps` the stack trace of an error names the line in it.

## 2.0.1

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
