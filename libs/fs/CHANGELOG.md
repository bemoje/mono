# @bemoje/fs

## 5.1.0

### Minor Changes

- ba58444: `removeWhenFree` removes a file or directory and `renameWhenFree` renames a file, each waiting while another process holds it.
- ed614d0: `walkDirectory` gives every path: some were left out, among them hard links and, on Windows, files that share their name with another. `ignoreInodes` has no effect any more. With `followSymlinks`, a circle of links ends, and what a link leads to outside the directory walked is given by its real path. It does not go into a directory that it is in already, as a volume mounted inside itself, and a very deep tree no longer overflows the stack. A directory that cannot be read itself throws the error of the file system. No longer depends on `walkdir`. New `createLoopDetector`: tells a walk of your own of a directory that it is in already.

### Patch Changes

- 7a2f455: `bfind` and `open-repo` no longer load `fs-extra`, and `resolveDirpathGlobs` does not either: `node:fs` is used, so a search, a build of the index and opening a repo load less.

## 5.0.1

### Patch Changes

- 5e85bfe: `resolveDirpathGlobs` tells `onUnresolvable` of a link that leads to nothing or into a loop with the newer glob too (15.0.20), which leaves such a link out by itself, so that nothing was told of it.

## 5.0.0

### Major Changes

- 0bf7a98: Breaking: the interfaces that held only data are type aliases now, with the same names and members: `Argument` and `Option` of cli, `FunctionSpyOptions` and `WrapMethodsStrategy` of fn, `WalkDirectoryOptionsWithStats` and `WalkDirectoryOptionsWithoutStats` of fs, `SearchCheckboxConfig` of prompt, `QueueReport`, `RunControl` and `TaskReport` of queue, `RexecResult` of regex, `FormatAsStringTableOptions` of table and `TemplateOptions` of template.

  Declaration merging (an `interface X {}` of your own that adds to one of them) no longer works: intersect instead, `type Mine = X & { ... }`.

### Minor Changes

- 61edb89: `resolveDirpathGlobs` takes an optional second argument, `onUnresolvable(dirpath, error)`, which is told of each directory it leaves out for an error. It now also leaves out a match that is in use or on a share that cannot be reached, instead of throwing.
- 4bc0062: New `isUnreadableError` and `isDeadPathError` tell whether what was thrown says that a path cannot be read or leads nowhere. `resolveDirpathGlobs` now also tells `onUnresolvable` of a directory that it cannot list for a glob, such as `X` in `X/*`, and of a match after a wildcard that it cannot look at, such as another user's `AppData` for `C:/Users/*/AppData`. It throws when either fails in a way that is not expected. `resolveDirpathGlobs` and `deleteOlderThan` leave out a path that is too long to follow instead of throwing.

### Patch Changes

- 5b6cded: The TSDoc names no other code and holds no `@param`: what is said about a parameter is on the parameter. No behaviour changes.
- c7d23a9: Messages and docs say `directory`.
- ee0f802: The examples in the TSDoc are written from files that are run before each release, so they work as shown. One whose use is obvious is gone. No behaviour changes.
- df88112: - `getHeadersFromCsvFile` keeps an empty first and last name of a header that is separated by tabs: `'\tname\t'` gives `['', 'name', '']`, where it gave `['name']`.
  - `getHeadersFromCsvFile` and `readFileFirstLine` close the file. One that was longer than what they read stayed open.
- 6844732: The TSDoc of `getFileAge` no longer has a `@param`. Its summary now says it measures from the last change of the content or the metadata, not from the creation. No behaviour changes.
- 6f96d2d: The callback of `updateJsonFile` and `updateJsonFileSync` gets a `Record<string, unknown>` in place of a bare `object` when nothing says what the file holds, so `pkg.version = '2.0.0'` compiles.
- 4324073: Each subpath of the package is a file of its own, where every one was the whole package in one file. A bundler that is given one function now takes that function and what it uses: from `@bemoje/iter`, esbuild takes 0.9 KB for `toObject`, minified, where it took the whole package, 11 KB. In node, an import of a subpath loads only the files it needs.

  - An import of the package itself (`@bemoje/iter`) loads every one of those files, so in node it takes longer than it did, about 0.4 ms a file on Windows: 30 ms in place of 3 ms for `@bemoje/iter`, 27 in place of 14 for `@bemoje/is`. An import of a subpath takes 3 to 5 ms for either. Where start time counts, import the subpaths.
  - Code and state that functions share still load once, whichever way they are imported.
  - A subpath exports only its own name: `import { filter } from '@bemoje/iter/map'`, which worked, now fails. Import each name from its own subpath, or from the package.
  - The README lists the types of the package too.

- cee97c6: The README is corrected where it did not match the package.
- Updated dependencies [5b6cded]
- Updated dependencies [ee0f802]
- Updated dependencies [f82b6ea]
- Updated dependencies [247df60]
- Updated dependencies [4324073]
- Updated dependencies [6f96d2d]
- Updated dependencies [cee97c6]
- Updated dependencies [e1acfdb]
- Updated dependencies [0bf7a98]
  - @bemoje/fn@4.0.0
  - @bemoje/table@4.0.0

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
