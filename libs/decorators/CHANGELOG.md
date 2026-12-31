# @bemoje/decorators

## 4.0.0

### Major Changes

- e1acfdb: `lazyProp(maxAge)` keeps to its `maxAge`:

  - A value is renewed once it is of that age, also when it is read often. Each read used to start the time anew.
  - It holds for a method too, where it was ignored.
  - Two members with the same decorator (`const lazy = lazyProp(1000)`) no longer share a value.

  `lazyProp`, `memoizeSync` and `memoizeAsync` throw a RangeError for a `maxAge` they cannot honour, right where the decorator is made: a text that is no time or starts with a minus sign, `NaN`, less than 1 ms, or more than 2147483647 ms (24.8 days). `lazyProp('30 days')` used to expire at once, and `memoizeSync('nonsense')` and `memoizeSync(0)` to keep a value forever: leave the `maxAge` out for that.

  `TimeoutWeakMap` of the map package, which `lazyProp` used, is gone with that package and has no replacement.

### Patch Changes

- 5b6cded: The TSDoc names no other code and holds no `@param`: what is said about a parameter is on the parameter. No behaviour changes.
- fb88648: `lazyProp`, `memoizeSync` and `memoizeAsync` throw a RangeError for a `maxAge` text that is only in part a time, such as `'5 min foo'`, `'5 meters'` (read as 5 minutes) or `'.5 s'` (read as 5 seconds).
- 4324073: Each subpath of the package is a file of its own, where every one was the whole package in one file. A bundler that is given one function now takes that function and what it uses: from `@bemoje/iter`, esbuild takes 0.9 KB for `toObject`, minified, where it took the whole package, 11 KB. In node, an import of a subpath loads only the files it needs.

  - An import of the package itself (`@bemoje/iter`) loads every one of those files, so in node it takes longer than it did, about 0.4 ms a file on Windows: 30 ms in place of 3 ms for `@bemoje/iter`, 27 in place of 14 for `@bemoje/is`. An import of a subpath takes 3 to 5 ms for either. Where start time counts, import the subpaths.
  - Code and state that functions share still load once, whichever way they are imported.
  - A subpath exports only its own name: `import { filter } from '@bemoje/iter/map'`, which worked, now fails. Import each name from its own subpath, or from the package.
  - The README lists the types of the package too.

- cee97c6: The README is corrected where it did not match the package.
- Updated dependencies [5b6cded]
- Updated dependencies [ee0f802]
- Updated dependencies [d6e89f4]
- Updated dependencies [8d90fd5]
- Updated dependencies [411292a]
- Updated dependencies [1dc338e]
- Updated dependencies [e1acfdb]
- Updated dependencies [7befc01]
- Updated dependencies [4324073]
- Updated dependencies [cee97c6]
  - @bemoje/object@6.0.0

## 3.0.6

### Patch Changes

- 9404e9b: The published package.json no longer declares `engines.node`: the lib runs anywhere, in a browser too.
- Updated dependencies [9404e9b]
  - @bemoje/map@4.0.1
  - @bemoje/types@5.0.2

## 3.0.5

### Patch Changes

- Updated dependencies [4f4ff39]
- Updated dependencies [d8078d8]
  - @bemoje/map@4.0.0
  - @bemoje/types@5.0.1

## 3.0.4

### Patch Changes

- Updated dependencies [61ea7d5]
  - @bemoje/types@5.0.0
  - @bemoje/map@3.0.4

## 3.0.3

### Patch Changes

- 0857881: An internal file exports one name, the name of the file: a type or helper that another file uses has a file of its own, and one that only its file uses is no longer exported. No API changed: the index and the `exports` are as they were.
- c74c721: Internal files export by name and not as a default export. No API changed: the index and the `exports` are as they were.
- 46039c1: The README marks the exports list as generated and overwritten.
- Updated dependencies [46039c1]
  - @bemoje/map@3.0.3
  - @bemoje/types@4.0.1

## 3.0.2

### Patch Changes

- e02daab: The source is formatted anew, by the new ESLint config: arrow functions have a body in braces. Nothing changes in what the package does.
- Updated dependencies [e02daab]
  - @bemoje/map@3.0.2

## 3.0.1

### Patch Changes

- 7992897: Every export of the package is declared in a file of its own, named as the export: a value in `src/<name>.ts`, a type in `src/types/<Name>.ts`. The index exports each one by name, and what the package exports is the same as before.

  For the packages with a minor bump (`fn`, `fs`, `object`, `regex`, `table`, `template`, `terminal`), the types that were declared beside a function are now importable by a subpath of their own, as every export is: `import type { FunctionSpyOptions } from '@bemoje/fn/FunctionSpyOptions'`.

- Updated dependencies [7992897]
- Updated dependencies [7992897]
  - @bemoje/map@3.0.1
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
- Updated dependencies [6804cf8]
- Updated dependencies [7f1d2ce]
- Updated dependencies [5ff342d]
- Updated dependencies [6fbd64a]
- Updated dependencies [e6ca1bd]
- Updated dependencies [6b2daa9]
- Updated dependencies [0845d4f]
- Updated dependencies [6697319]
- Updated dependencies [17282fc]
- Updated dependencies [17282fc]
  - @bemoje/map@3.0.0
  - @bemoje/types@3.0.0

## 2.1.0

### Minor Changes

- 3dfecf8: The dependencies are upgraded to their latest versions, some of them by a major version, and that raises what the package needs:

  - `@bemoje/cli`, `@bemoje/date` and `@bemoje/decorators` use `enhanced-ms` 5, which is an ES module only. Loaded with `import` nothing changes. Loaded with `require()`, the package now needs Node 22.12 or newer, the first version in which `require()` loads an ES module.
  - `@bemoje/monorepo` uses `typescript` 6 (it was 5), `glob` 15 and `upath` 3.

  No change in the API. A duration that cannot be parsed, given to `lazyProp`, `memoizeSync` or `memoizeAsync`, counts as 0 as before.

## 2.0.3

### Patch Changes

- 551acf1: The package now includes source maps (`index.js.map` and `index.cjs.map`) that hold the TypeScript source. A debugger shows that source, and with `node --enable-source-maps` the stack trace of an error names the line in it.

## 2.0.2

### Patch Changes

- deps
- ebad3dd: Use local workspace map dep

## 2.0.1

### Patch Changes

- fix build pipeline
- d7a97e3: Rebuilt with the current versions of the libraries that are bundled into it. Its own code changed in style at most: no change in its own behaviour or API.

## 2.0.0

### Major Changes

- e3937a4: This is the initial major release batch for the @bemoje/mono workspace.
  - **Build & CI Overhaul:** Introduced hash-based build caching, updated Turbo configurations, integrated Publint / @arethetypeswrong/cli into the build pipeline, and refined test-coverage workflows.
  - **CLI Framework:** Major refactoring of `@mono/cli` providing unified API, robust hooks, validation, and subcommands. Updated `devkit` inner CLI to utilize the new toolset.
  - **Utilities & Libraries Update:** Migrated several utilities to `es-toolkit`, expanded typescript utilities (`AllKeys`, `CommonKeys`), added new async dependency queues, and expanded `@mono/monorepo` functionality.
  - **Code Quality:** Enforced stricter ESLint configurations, introduced `eslint-plugin-unicorn`, configured import splitting rules, and added pre-commit hooks via `lint-staged`.
  - **Apps:** Major updates to `linkedin-resume` introducing Markdown resume generation formats and interactive login flows. Implemented interactive clack prompts in `pkg-runner`.
