# @bemoje/fs

## 4.1.0

### Minor Changes

- 33038b0: New `downloadFile({ url, filepath })` downloads a file with `fetch` and returns its filepath, or the Error if it fails. The file is only created or replaced once the download is complete.

### Patch Changes

- 47d4dbc: `resolveDirpathGlobs` and `deleteOlderThan` no longer fail on a link that leads nowhere. `resolveDirpathGlobs` also leaves out a link to a file and a directory that there is no right to resolve, as `C:/*` matches on Windows.
- Updated dependencies [b8d2eb0]
  - @bemoje/object@5.0.2
  - @bemoje/table@3.1.4

## 4.0.1

### Patch Changes

- Updated dependencies [d8078d8]
- Updated dependencies [60eb7ed]
  - @bemoje/object@5.0.0

## 4.0.0

### Major Changes

- db2682d: `updateJsonFile` and `updateJsonFileSync` use the default value only when the file is missing. A file that is not JSON, or cannot be read, now throws and is left as it is, where it used to be overwritten. A caller that relied on the default for such a file must catch the error.

  A thrown value that is not an Error arrives as the `cause` of an Error (`toError` of `@bemoje/object`); an Error as it is.

### Patch Changes

- 46039c1: The README marks the exports list as generated and overwritten.
- Updated dependencies [0857881]
- Updated dependencies [42a1b93]
- Updated dependencies [46039c1]
  - @bemoje/object@4.2.0
  - @bemoje/table@3.1.2

## 3.2.1

### Patch Changes

- e02daab: The source is formatted anew, by the new ESLint config: arrow functions have a body in braces. Nothing changes in what the package does.
- Updated dependencies [e02daab]
  - @bemoje/table@3.1.1

## 3.2.0

### Minor Changes

- dcf0c61: `resolveDirpathGlobs(globs)` gives the directories that the globs match, as roots to walk: each once, as written on disk with forward slashes, without those inside another of them, sorted.

## 3.1.0

### Minor Changes

- 7992897: Every export of the package is declared in a file of its own, named as the export: a value in `src/<name>.ts`, a type in `src/types/<Name>.ts`. The index exports each one by name, and what the package exports is the same as before.

  For the packages with a minor bump (`fn`, `fs`, `object`, `regex`, `table`, `template`, `terminal`), the types that were declared beside a function are now importable by a subpath of their own, as every export is: `import type { FunctionSpyOptions } from '@bemoje/fn/FunctionSpyOptions'`.

### Patch Changes

- Updated dependencies [7992897]
  - @bemoje/table@3.1.0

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

- be67f6e: `updateJsonFile` and `updateJsonFileSync` write the file only when the result of the update differs from what the file holds. They wrote it on every call. A file that does not exist, or that is not JSON, is still written whatever the update returns.

  The file is written indented by two spaces, with a newline at the end. It was written as one line.

- 9b28b4a: The two parts of `@bemoje/table` that need node have moved, and the lib now also loads in a browser.

  - `TableFormatter`, which formats a table for a terminal, is in `@bemoje/terminal`: import it from `@bemoje/terminal/TableFormatter`. `@bemoje/table` no longer exports it.
  - `getHeadersFromCsvFile`, which reads a file, is in `@bemoje/fs`: import it from `@bemoje/fs/getHeadersFromCsvFile`. `@bemoje/table` no longer exports it.
  - `@bemoje/table` keeps `formatAsStringTable`, `objectsToTable`, `iterateTableArrayAsObjects` and `parseCsvHeaderLine`, and depends only on `@bemoje/string`.
  - `@bemoje/profiler` takes `TableFormatter` from `@bemoje/terminal`. What it prints is unchanged.

### Patch Changes

- e86fa8e: The list of exports in the README is whole: a summary with a parenthesis or an `@` in it is no longer cut short, and each export is described from its own file.
- Updated dependencies [6804cf8]
- Updated dependencies [7f1d2ce]
- Updated dependencies [5ff342d]
- Updated dependencies [e6ca1bd]
- Updated dependencies [17282fc]
- Updated dependencies [9b28b4a]
  - @bemoje/table@3.0.0

## 2.0.3

### Patch Changes

- 3dfecf8: The dependencies are upgraded to their latest versions; where the package uses `upath`, that is now version 3. No change in behaviour or in the API.

## 2.0.2

### Patch Changes

- 551acf1: The package now includes source maps (`index.js.map` and `index.cjs.map`) that hold the TypeScript source. A debugger shows that source, and with `node --enable-source-maps` the stack trace of an error names the line in it.

## 2.0.1

### Patch Changes

- fix build pipeline
- d7a97e3: Internal refactoring only: callbacks that do nothing but return a value are written as arrow functions without a body. No change in behaviour or in the API.

## 2.0.0

### Major Changes

- e3937a4: This is the initial major release batch for the @bemoje/mono workspace.
  - **Build & CI Overhaul:** Introduced hash-based build caching, updated Turbo configurations, integrated Publint / @arethetypeswrong/cli into the build pipeline, and refined test-coverage workflows.
  - **CLI Framework:** Major refactoring of `@mono/cli` providing unified API, robust hooks, validation, and subcommands. Updated `devkit` inner CLI to utilize the new toolset.
  - **Utilities & Libraries Update:** Migrated several utilities to `es-toolkit`, expanded typescript utilities (`AllKeys`, `CommonKeys`), added new async dependency queues, and expanded `@mono/monorepo` functionality.
  - **Code Quality:** Enforced stricter ESLint configurations, introduced `eslint-plugin-unicorn`, configured import splitting rules, and added pre-commit hooks via `lint-staged`.
  - **Apps:** Major updates to `linkedin-resume` introducing Markdown resume generation formats and interactive login flows. Implemented interactive clack prompts in `pkg-runner`.
