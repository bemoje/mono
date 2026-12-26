# @bemoje/iter

## 6.1.1

### Patch Changes

- b8d2eb0: The examples of the README import what the package exports and give the results they say.

## 6.1.0

### Minor Changes

- ff4e886: The types of `sortBy` and `sortByAsync` can be imported by name: `AsyncSortOptions`, `RankOf`, `SortKey`, `SortKeys`, `SortOrder` and `Sortable`.

## 6.0.0

### Major Changes

- 947dd20: `sortBy` and `sortByAsync` compare what the selector gives by its string, as `toSorted` does with no comparator, unless told how. They compared numbers, bigints and Dates by value before: say `numeric` to keep that, `sortBy(people, { by: (p) => p.age, numeric: true })` and `sortByAsync(people, rank, { numeric: true })`. A selector may now give anything that has a string, a boolean or `undefined` too; `undefined` comes last.

  `sortBy` and `sortBy.iterable` take several keys: `sortBy(people, 'name', { by: 'age', numeric: true })` orders by name, then by age where the names are the same. A key is a selector or the name of a property of the value, alone or as `by` of `{ by, descending, numeric, natural, locale }`: `natural` puts 'file2' before 'file10', `locale` compares strings as that locale does, `descending` turns the order of the key around. `sortByAsync`, `sortByAsync.iterable` and `sortBy.asyncIterable` take the same order in their options.

### Minor Changes

- 9f24cde: `concat`, `concat.iterables` and `concat.asyncIterables` take arrays, Sets, Maps or iterables of different element types and give the union: `concat(['a'], [1])` is `(string | number)[]`. Same-typed calls give what they gave, and an explicit type argument still works.

### Patch Changes

- 4c98687: When a helper refuses another iterable at run time, the message names only a form the helper has, the one for what was passed: `map.iterable` for an iterable, `map.asyncIterable` for an async iterable, `concat.iterables` and `concat.asyncIterables` for `concat`. A helper with no such form says what it takes and names none.

## 5.0.1

### Patch Changes

- 9404e9b: The published package.json no longer declares `engines.node`: the lib runs anywhere, in a browser too.

## 5.0.0

### Major Changes

- 60eb7ed: A new lib, with no dependencies: the classic helpers, strongly typed, a callback getting what the native method of its container gives.

  - One function for each helper takes an array, a Map, a Set or a plain object and gives the same kind back: `filter`, `map`, `forEach`, `reduce`, `reduceRight`, `sort`, `sortBy`, `reverse`, `concat`, `every`, `some`, `find`, `findLast`, `flatMap`. `filterKeys`, `mapKeys`, `sortKeys`, `keyOf` and `lastKeyOf` work on the keys of a Map or an object; `indexOf` is for an array. Every result is a new collection.
  - An `Async` form where a callback can be awaited: `filterAsync`, `filterKeysAsync`, `mapAsync`, `mapKeysAsync`, `forEachAsync`, `reduceAsync`, `reduceRightAsync`, `sortByAsync`, `everyAsync`, `someAsync`, `findAsync`, `findLastAsync`, `flatMapAsync`, and `findIndexAsync` for an array. `options.concurrency` caps how many callbacks run at once; `ctx.stop()`, the last parameter of a filter, forEach and reduce callback, starts no further one; once a callback rejects, no further one starts. The lib runs them itself: `es-toolkit` is no longer a dependency. A reduce runs one step after another.
  - Any other iterable has a form of its own on the helper: `<helper>.iterable` for an Iterable (lazy for `filter`, `map`, `flatMap` and `concat.iterables`) and `<helper>.asyncIterable` for an AsyncIterable, such as `map.iterable`, `find.asyncIterable`, `sortBy.iterable`, `indexOf.iterable`; `<helper>Async.iterable` reads an ordinary iterable with an awaited callback. The helper itself refuses another iterable, at compile time and at run time.
  - A reduce takes a first value or none, as the native one: with none, an empty input throws a `TypeError`. A type guard narrows what a sync `filter`, `find` and `findLast` give; in an object it narrows each value by its own type and leaves out a key whose value can never pass. `flatMap` of a Map and an object takes a mapper that gives pairs. An own `__proto__` key of an object stays an own key.
  - Every export of 4.0.2 is gone or has a new shape: `filterMap`, `filterSet`, `mapMap`, `mapSet`, `mapObject`, `reduceMap`, `reduceSet`, `reduceObject` and `forEachObject` are `filter`, `map`, `reduce` and `forEach`; `filterArray`, `mapArray`, `forEachArray`, `reduceArray`, `forEachMap` and `forEachSet` too; `filterIterable`, `mapIterable`, `reduceIterable` and `forEachIterable` are `filter.iterable`, `map.iterable`, `reduce.iterable` and `forEach.iterable`; the `…IterableKeys`, `…IterableValues` and `…IterableEntries` functions have no successor: a list of pairs is an array, or `new Map(pairs)`; `toObjectIterable` is `toObject`.

### Minor Changes

- a3f5a2d: New `findKey`, `findLastKey`, `findKeyAsync` and `findLastKeyAsync` give the first or last key of a Map or a plain object whose value a predicate holds for, or `undefined`. New `findLastIndexAsync` gives the greatest index of an array an awaited predicate holds for, or `-1`. New `findIndices` and `findIndicesAsync` give every such index of an array, ascending; `findIndices.iterable` and `findIndices.asyncIterable` give them lazily for any iterable.

## 4.0.2

### Patch Changes

- 46039c1: The README marks the exports list as generated and overwritten.
- Updated dependencies [0857881]
- Updated dependencies [42a1b93]
- Updated dependencies [46039c1]
  - @bemoje/object@4.2.0

## 4.0.1

### Patch Changes

- e02daab: The source is formatted anew, by the new ESLint config: arrow functions have a body in braces. Nothing changes in what the package does.
- Updated dependencies [e02daab]
  - @bemoje/object@4.1.1

## 4.0.0

### Major Changes

- 7992897: There is one `filterObject`, in `@bemoje/object`. An export name is now unique across the packages, and both had one.

  - `@bemoje/object`: `filterObject` narrows the result when the predicate is a type guard: `filterObject(obj, (value): value is string => typeof value === 'string')` returns `Partial<Record<keyof T, string>>`. A predicate that returns a boolean gives what it gave before.
  - `@bemoje/iter`: **removed** `filterObject` and the subpath `@bemoje/iter/filterObject`. Import it from `@bemoje/object/filterObject`: its predicate takes `(value, key, obj)`.

### Patch Changes

- Updated dependencies [7992897]
- Updated dependencies [7992897]
  - @bemoje/object@4.1.0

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

- 17282fc: Rebuilt with the current versions of the libraries that are bundled into it.
- Updated dependencies [6804cf8]
- Updated dependencies [7f1d2ce]
- Updated dependencies [5ff342d]
- Updated dependencies [6fbd64a]
- Updated dependencies [e6ca1bd]
- Updated dependencies [e86fa8e]
- Updated dependencies [17282fc]
  - @bemoje/object@4.0.0

## 2.0.3

### Patch Changes

- 3dfecf8: Internal refactoring only, for the rules of a newer `eslint-plugin-unicorn`: an `if`/`else` that only picks one of two values is written as a conditional expression. No change in behaviour or in the API.

## 2.0.2

### Patch Changes

- 551acf1: The package now includes source maps (`index.js.map` and `index.cjs.map`) that hold the TypeScript source. A debugger shows that source, and with `node --enable-source-maps` the stack trace of an error names the line in it.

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
