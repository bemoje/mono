# @bemoje/table

## 4.0.0

### Major Changes

- e1acfdb: One function each way between objects and a table, and the table functions of the array package, which is gone.

  - `objectsToTable` takes its headers as an option: `objectsToTable(objects, { headers })`. With none, the columns are the keys as first seen, no longer sorted. A property that is missing or `undefined` gives `undefined`, or the new option `emptyCell`: pass `emptyCell: ''` for what it gave before. `null` is kept, and the header row is a copy of your headers. It also takes the place of `arrObjectsToTable`.
  - New `tableToObjects(rows, { headers, ignoreHeaders })`, in place of `iterateTableArrayAsObjects`, `arrTableToObjects` and `arrTableIterateAsObjects`. It returns an array, takes the first row as the headers when you give none, throws for a row that is longer or shorter than the headers, and makes an own key of a `__proto__` header. An ignored header that is not there is no error, as it was for `arrTableIterateAsObjects`.
  - New `tableEachToString`, in place of `arrTableEachToString`. It gives `''` for `null` too, which was the word `null`.
  - New `tableRemoveColumns`, in place of `arrTableRemoveColumns`. It takes cells of any type, reads a header as text, and always returns a copy.
  - New `tableToCsv(table, delimiter)`, in place of `arrTableToCsv`. A cell that holds the delimiter, a quote or a line break is quoted; it used to lose every `;` and its line breaks. `null` and `undefined` are empty cells. The third parameter is gone: to have no line break in a cell, replace it first. A delimiter that is not one character, or is a quote or a line break, throws.
  - `parseCsvHeaderLine` does not split inside quotes, and makes one quote of two there, so it reads back what `tableToCsv` writes: `'"a;b";c'` gives `['a;b', 'c']`, where it gave `['"a', 'b"', 'c']`. `getHeadersFromCsvFile` of `@bemoje/fs` uses it. The package no longer depends on `@bemoje/string`.

- 0bf7a98: Breaking: the interfaces that held only data are type aliases now, with the same names and members: `Argument` and `Option` of cli, `FunctionSpyOptions` and `WrapMethodsStrategy` of fn, `WalkDirectoryOptionsWithStats` and `WalkDirectoryOptionsWithoutStats` of fs, `SearchCheckboxConfig` of prompt, `QueueReport`, `RunControl` and `TaskReport` of queue, `RexecResult` of regex, `FormatAsStringTableOptions` of table and `TemplateOptions` of template.

  Declaration merging (an `interface X {}` of your own that adds to one of them) no longer works: intersect instead, `type Mine = X & { ... }`.

### Patch Changes

- 5b6cded: The TSDoc names no other code and holds no `@param`: what is said about a parameter is on the parameter. No behaviour changes.
- ee0f802: The examples in the TSDoc are written from files that are run before each release, so they work as shown. One whose use is obvious is gone. No behaviour changes.
- 4324073: Each subpath of the package is a file of its own, where every one was the whole package in one file. A bundler that is given one function now takes that function and what it uses: from `@bemoje/iter`, esbuild takes 0.9 KB for `toObject`, minified, where it took the whole package, 11 KB. In node, an import of a subpath loads only the files it needs.

  - An import of the package itself (`@bemoje/iter`) loads every one of those files, so in node it takes longer than it did, about 0.4 ms a file on Windows: 30 ms in place of 3 ms for `@bemoje/iter`, 27 in place of 14 for `@bemoje/is`. An import of a subpath takes 3 to 5 ms for either. Where start time counts, import the subpaths.
  - Code and state that functions share still load once, whichever way they are imported.
  - A subpath exports only its own name: `import { filter } from '@bemoje/iter/map'`, which worked, now fails. Import each name from its own subpath, or from the package.
  - The README lists the types of the package too.

- cee97c6: The README is corrected where it did not match the package.

## 3.1.4

### Patch Changes

- b8d2eb0: The examples of the README import what the package exports and give the results they say.
- Updated dependencies [b8d2eb0]
  - @bemoje/string@4.0.5

## 3.1.3

### Patch Changes

- 9404e9b: The published package.json no longer declares `engines.node`: the lib runs anywhere, in a browser too.
- Updated dependencies [9404e9b]
  - @bemoje/string@4.0.4

## 3.1.2

### Patch Changes

- 0857881: An internal file exports one name, the name of the file: a type or helper that another file uses has a file of its own, and one that only its file uses is no longer exported. No API changed: the index and the `exports` are as they were.
- 46039c1: The README marks the exports list as generated and overwritten.
- Updated dependencies [46039c1]
  - @bemoje/string@4.0.3

## 3.1.1

### Patch Changes

- e02daab: The source is formatted anew, by the new ESLint config: arrow functions have a body in braces. Nothing changes in what the package does.
- Updated dependencies [e02daab]
  - @bemoje/string@4.0.2

## 3.1.0

### Minor Changes

- 7992897: Every export of the package is declared in a file of its own, named as the export: a value in `src/<name>.ts`, a type in `src/types/<Name>.ts`. The index exports each one by name, and what the package exports is the same as before.

  For the packages with a minor bump (`fn`, `fs`, `object`, `regex`, `table`, `template`, `terminal`), the types that were declared beside a function are now importable by a subpath of their own, as every export is: `import type { FunctionSpyOptions } from '@bemoje/fn/FunctionSpyOptions'`.

### Patch Changes

- Updated dependencies [7992897]
  - @bemoje/string@4.0.1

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

- 9b28b4a: The two parts of `@bemoje/table` that need node have moved, and the lib now also loads in a browser.

  - `TableFormatter`, which formats a table for a terminal, is in `@bemoje/terminal`: import it from `@bemoje/terminal/TableFormatter`. `@bemoje/table` no longer exports it.
  - `getHeadersFromCsvFile`, which reads a file, is in `@bemoje/fs`: import it from `@bemoje/fs/getHeadersFromCsvFile`. `@bemoje/table` no longer exports it.
  - `@bemoje/table` keeps `formatAsStringTable`, `objectsToTable`, `iterateTableArrayAsObjects` and `parseCsvHeaderLine`, and depends only on `@bemoje/string`.
  - `@bemoje/profiler` takes `TableFormatter` from `@bemoje/terminal`. What it prints is unchanged.

### Minor Changes

- 7f1d2ce: The other `@bemoje` packages that this one uses are now its dependencies, installed beside it, where it carried a copy of each of them in its own files. A class or function of one of them is then one and the same wherever several `@bemoje` packages are installed together, and a fix in one of them reaches this package without a new release of it. What the package exports is unchanged.

### Patch Changes

- 6804cf8: It imports single files of the libs of this repo that it uses, not their index. Nothing changes in how it is used.
- 17282fc: Rebuilt with the current versions of the libraries that are bundled into it.
- Updated dependencies [5ff342d]
- Updated dependencies [e6ca1bd]
- Updated dependencies [84bfbf6]
- Updated dependencies [e86fa8e]
- Updated dependencies [84bfbf6]
  - @bemoje/string@4.0.0

## 2.0.4

### Patch Changes

- 3dfecf8: Internal refactoring only, for the rules of a newer `eslint-plugin-unicorn`: an `if`/`else` that only picks one of two values is written as a conditional expression. No change in behaviour or in the API.
- 3dfecf8: The dependencies are upgraded to their latest versions; where the package uses `upath`, that is now version 3. No change in behaviour or in the API.

## 2.0.3

### Patch Changes

- 551acf1: The package now includes source maps (`index.js.map` and `index.cjs.map`) that hold the TypeScript source. A debugger shows that source, and with `node --enable-source-maps` the stack trace of an error names the line in it.
- 551acf1: `date-fns` is no longer installed with the package. Only a test used it.

## 2.0.2

### Patch Changes

- deps
- ebad3dd: Use local workspace map dep

## 2.0.1

### Patch Changes

- fix build pipeline
- d7a97e3: Added `es-toolkit` and `date-fns` to the dependencies. The code of `@mono/number` that is bundled into this package imports `es-toolkit`.

## 2.0.0

### Major Changes

- e3937a4: This is the initial major release batch for the @bemoje/mono workspace.
  - **Build & CI Overhaul:** Introduced hash-based build caching, updated Turbo configurations, integrated Publint / @arethetypeswrong/cli into the build pipeline, and refined test-coverage workflows.
  - **CLI Framework:** Major refactoring of `@mono/cli` providing unified API, robust hooks, validation, and subcommands. Updated `devkit` inner CLI to utilize the new toolset.
  - **Utilities & Libraries Update:** Migrated several utilities to `es-toolkit`, expanded typescript utilities (`AllKeys`, `CommonKeys`), added new async dependency queues, and expanded `@mono/monorepo` functionality.
  - **Code Quality:** Enforced stricter ESLint configurations, introduced `eslint-plugin-unicorn`, configured import splitting rules, and added pre-commit hooks via `lint-staged`.
  - **Apps:** Major updates to `linkedin-resume` introducing Markdown resume generation formats and interactive login flows. Implemented interactive clack prompts in `pkg-runner`.
