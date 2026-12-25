# @bemoje/map

## 4.0.2

### Patch Changes

- Updated dependencies [9f24cde]
- Updated dependencies [4c98687]
- Updated dependencies [947dd20]
  - @bemoje/iter@6.0.0

## 4.0.1

### Patch Changes

- 9404e9b: The published package.json no longer declares `engines.node`: the lib runs anywhere, in a browser too.
- Updated dependencies [9404e9b]
  - @bemoje/fn@3.1.4
  - @bemoje/iter@5.0.1
  - @bemoje/object@5.0.1
  - @bemoje/types@5.0.2

## 4.0.0

### Major Changes

- 4f4ff39: `sort` is now `mapSort`: `sort` is a function of `@bemoje/iter`, and a name is one lib's only. `ExtMap` takes its `filter`, `map`, `mapKeys`, `mapValues` and `reduce` from the new functions of `@bemoje/iter` (`filter`, `map`, `map.iterable`, `mapKeys`, `reduce`), and does the same. Its `toObject` keeps an own `__proto__` key as an own key.

### Patch Changes

- Updated dependencies [d8078d8]
- Updated dependencies [60eb7ed]
- Updated dependencies [a3f5a2d]
- Updated dependencies [60eb7ed]
- Updated dependencies [d8078d8]
  - @bemoje/object@5.0.0
  - @bemoje/iter@5.0.0
  - @bemoje/types@5.0.1

## 3.0.5

### Patch Changes

- ca23c96: The declaration file types the methods of `ExtMap` (`load`, `sortByKeys`, `valuesArray` and the rest): they were declared on a module that the built file does not have, so TypeScript did not see them.

## 3.0.4

### Patch Changes

- Updated dependencies [61ea7d5]
- Updated dependencies [61ea7d5]
- Updated dependencies [61ea7d5]
  - @bemoje/object@4.3.0
  - @bemoje/fn@3.1.3
  - @bemoje/types@5.0.0

## 3.0.3

### Patch Changes

- 46039c1: The README marks the exports list as generated and overwritten.
- Updated dependencies [0857881]
- Updated dependencies [42a1b93]
- Updated dependencies [46039c1]
  - @bemoje/object@4.2.0
  - @bemoje/fn@3.1.2
  - @bemoje/iter@4.0.2
  - @bemoje/types@4.0.1

## 3.0.2

### Patch Changes

- e02daab: The source is formatted anew, by the new ESLint config: arrow functions have a body in braces. Nothing changes in what the package does.
- Updated dependencies [e02daab]
  - @bemoje/fn@3.1.1
  - @bemoje/iter@4.0.1
  - @bemoje/object@4.1.1

## 3.0.1

### Patch Changes

- 7992897: Every export of the package is declared in a file of its own, named as the export: a value in `src/<name>.ts`, a type in `src/types/<Name>.ts`. The index exports each one by name, and what the package exports is the same as before.

  For the packages with a minor bump (`fn`, `fs`, `object`, `regex`, `table`, `template`, `terminal`), the types that were declared beside a function are now importable by a subpath of their own, as every export is: `import type { FunctionSpyOptions } from '@bemoje/fn/FunctionSpyOptions'`.

- Updated dependencies [7992897]
- Updated dependencies [7992897]
- Updated dependencies [7992897]
  - @bemoje/fn@3.1.0
  - @bemoje/object@4.1.0
  - @bemoje/iter@4.0.0
  - @bemoje/types@4.0.0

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

- 6b2daa9: `ExtMap` is deprecated: use a plain `Map` with the functions of this lib, of `@bemoje/iter` and of `@bemoje/object`, which do the same and take any Map. It will be removed in a later major version.

  Until then it is a real `Map`: it extends `Map`, where it kept a Map behind it and passed every call on.

  - `extMap instanceof Map` is true, and whatever takes a Map takes it (`new Map(extMap)`, `structuredClone`).
  - Its `target` property is gone: the entries are in the map itself. `toMap()` gives a plain Map of them, as before.
  - `ExtMap.map` gives a map of the key and the value that the mapper returns for each entry, as its type says. It kept the old key and stored the returned pair as the value.
  - `countUniques` returns a plain `Map`, not an `ExtMap`: use `sortByValues`, `entriesArray` and the other functions on it.
  - The lib no longer depends on `@bemoje/composition`, and `ExtMap` no longer imports node's `util` to be shown by `console.log`.

### Minor Changes

- 7f1d2ce: The other `@bemoje` packages that this one uses are now its dependencies, installed beside it, where it carried a copy of each of them in its own files. A class or function of one of them is then one and the same wherever several `@bemoje` packages are installed together, and a fix in one of them reaches this package without a new release of it. What the package exports is unchanged.

### Patch Changes

- 6804cf8: It imports single files of the libs of this repo that it uses, not their index. Nothing changes in how it is used.
- 6fbd64a: Imports single functions and types from the packages it depends on (`es-toolkit/predicate/isFunction`, `@bemoje/types/Any`) instead of the whole package. Nothing changes in how it is used.
- 0845d4f: `TimeoutWeakMap` uses only the timers that every platform has, so `@bemoje/map` and `@bemoje/decorators` (whose `lazyProp` with a `maxAge` uses it) also load in a browser. In node its timers still do not keep the process alive.

  - An entry that replaces another gets its whole time. The timer of the replaced entry was left running, and removed the new entry when the time of the old one was over.
  - Reading an entry gives it its whole time again by stopping its timer and starting a new one, with the timeout the entry was set with. It used a method that only node's timers have.
  - For a class that extends it: the entries in `wmap` also hold the timeout of the entry, and the two new protected methods `refresh` and `startTimer` do the timer work.

- 17282fc: Rebuilt with the current versions of the libraries that are bundled into it.
- Updated dependencies [4efdf62]
- Updated dependencies [6804cf8]
- Updated dependencies [7f1d2ce]
- Updated dependencies [5ff342d]
- Updated dependencies [6fbd64a]
- Updated dependencies [e6ca1bd]
- Updated dependencies [6697319]
- Updated dependencies [e86fa8e]
- Updated dependencies [17282fc]
- Updated dependencies [17282fc]
  - @bemoje/fn@3.0.0
  - @bemoje/object@4.0.0
  - @bemoje/iter@3.0.0
  - @bemoje/types@3.0.0

## 2.1.3

### Patch Changes

- 3dfecf8: The dependencies are upgraded to their latest versions; where the package uses `upath`, that is now version 3. No change in behaviour or in the API.

## 2.1.2

### Patch Changes

- 551acf1: The package now includes source maps (`index.js.map` and `index.cjs.map`) that hold the TypeScript source. A debugger shows that source, and with `node --enable-source-maps` the stack trace of an error names the line in it.

## 2.1.1

### Patch Changes

- deps
- ebad3dd: Use local workspace map dep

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
