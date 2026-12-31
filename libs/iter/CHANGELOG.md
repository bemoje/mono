# @bemoje/iter

## 7.0.0

### Major Changes

- e1acfdb: New:

  - `countValues`: a Map of how often each value of an iterable occurs, in the order the values are first seen.
  - `findIndex`, with `.iterable` and `.asyncIterable`: the first index that a predicate holds for, or `-1`.
  - `keysOf`, `valuesOf` and `entriesOf`, which come from `@bemoje/object`: what a Map or an object holds, in an array. An entry of an object has the type of its key and its value together, so the key narrows the value. They throw for a Set, an array, an iterator and an instance of a class.
  - `swap`, `hasDuplicates` with `.iterable`, `sortedInsertionIndex`, `commonKeys` and `uniqueKeys`, which come from the array package.

  The array and map packages are gone, and this is where their functions on collections went:

  - `countUniques` is `countValues`, not sorted: for the most first, `sort(countValues(values), (a, b) => b - a)`.
  - `arrFindIndices(array, predicate)` and `arrIndicesOf(array, value)` are `findIndices`: `findIndices(array, (v) => v === value)`.
  - `arrSortNumeric(array)` is `sortBy(array, { by: (v) => v, numeric: true })`. It returns a copy, and `NaN` goes last.
  - `arrSwap(array, from, to)` is `swap`. It returns a copy, and throws a RangeError for an index that is not in the array.
  - `arrHasDuplicates(array)` is `hasDuplicates`, and also takes a readonly array.
  - `arrSortedInsertionIndex(array, value, compare)` is `sortedInsertionIndex`. The comparator may be left out where `sort` needs none: strings then go by code unit. An `undefined` is last, and is not handed to the comparator.
  - `arrObjectsCommonKeys(objects)` and `arrObjectsUniqueKeys(objects)` are `commonKeys` and `uniqueKeys`. They take a readonly array and only plain objects, type a number key as its string, and leave a symbol key out of the type. `commonKeys([])` is `[]`, which threw, and an optional key that every object has is in its type.
  - `arrMapMutable(array, f)` is `map`, which returns a copy.
  - `sortByKeys`, `sortByValues` and `mapReverse` are `sortKeys`, `sort` and `reverse`, and `mapSort(map, compare)` is `new Map(sort.iterable(map, compare))`. They return a new Map and leave the one given as it is.
  - The methods of `ExtMap` are the functions of this package on a plain Map, and `getOrDefault` is `getOrCreate` of `@bemoje/object`.
  - `entriesArray(map)`, `keysArray(map)`, `valuesArray(map)` and `toMap(map)` are `[...map]`, `[...map.keys()]`, `[...map.values()]` and `new Map(map)`. `mapUpdate(map, key, update)` is `map.set(key, update(map.get(key)))`, and `mapLoad` a loop of `map.set`.
  - What is not named here or in the changelogs of `@bemoje/object`, `@bemoje/table`, `@bemoje/md` and `@bemoje/decorators` has no replacement, such as `isGenericMap`.

  The nine async searches are gone: `everyAsync`, `someAsync`, `findAsync`, `findLastAsync`, `findIndexAsync`, `findLastIndexAsync`, `findIndicesAsync`, `findKeyAsync` and `findLastKeyAsync`, and the `.iterable` forms of the first three. `every.asyncIterable`, `some.asyncIterable`, `find.asyncIterable` and `findIndices.asyncIterable` stay. Use instead:

  - One at a time, stopping at the answer: a `for` loop with an `await`, `for (const value of values) if (await isValid(value)) return value`.
  - All at once: `mapAsync`, then the sync search. `const holds = await mapAsync(values, isValid)`, then `holds.some(Boolean)`, `holds.every(Boolean)`, `holds.indexOf(true)` or `values.find((_, index) => holds[index])`. For a Map or an object, `findKey(await mapAsync(map, isValid), Boolean)`.

  Also different:

  - `filter.iterable` and `map.iterable` give the native iterator helpers: the iterable is opened when they are called, no longer at the first read. Its values are still read one at a time, as they are asked for.
  - `reduce.iterable` of an empty input with no first value throws the native `TypeError`, with its message.
  - `reduce`, `reduceRight` and their `Async` forms read a Set by its iterator, as `filter` and `map` do, no longer by `entries()`: this differs only for a subclass that has an iterator of its own.
  - `sort` of a Map or an object with no comparator throws for a value that has no string (`Object.create(null)`) also when it is the only one.
  - An error names the function right when the code is minified.

  A function takes only a plain object, one whose prototype is `Object.prototype` or `null`:

  - A Promise and an async iterable do not compile. A forgotten `await` compiled, and `map(promise, f)` gave `{}`. An object type with a key named `then` does not compile either.
  - An instance of a class, such as a Date, throws a TypeError. The result was an object of its own fields, typed as the instance. Use `{ ...instance }`. The same goes for `process.env`: `{ ...process.env }`. A Date and a function do not compile.
  - `concat` throws for a later collection of another kind than the first, which was lost or put in as a value.

  What no longer compiles, though the order at run time is as it was:

  - `sort` with no comparator, `sort.iterable` and `sort.asyncIterable` too, of numbers, bigints, Dates or objects: `sort([10, 9, 1])` gives `[1, 10, 9]`. Give it one: `sort(values, (a, b) => a - b)`.
  - `sortKeys` with no comparator, of a Map whose keys are numbers, bigints, Dates or objects: `sortKeys(map, (a, b) => a - b)`.
  - `sortBy` and `sortByAsync` with no method, by a number, a bigint or a Date: `sortBy(users, 'age')` is `sortBy(users, { by: 'age', numeric: true })`. The type `Sortable` is `string | boolean | null | undefined`.

  Types that were wrong:

  - An `any` gives an `any`, or the result that every kind has. It was taken for an object.
  - A number key of an object is there, as its string: `find({ 1: 'one' }, f)` was typed `undefined`, and the value in a callback `never`.
  - `map` and `mapAsync` of an object keep an optional key optional, and `filterKeys` with a type guard too.
  - `concat` of objects gives a key the type of the last one that has it, for up to some hundred objects. A shared key was typed `never`, and four objects gave a false union.
  - `filter`, `filterAsync`, `filterKeys` and `filterKeysAsync` of a `Record<string, V>` give one, with no `undefined` in its values.
  - `every` narrows the collection by a type guard, as the native one does.
  - `toObject`, `mapKeys` and `flatMap` of an object, and the `Async` forms, type a literal key as optional: nothing says that it is there. `toObject` gives each key the type of its value, and keeps a symbol and a number key.
  - `mapAsync`, `mapKeysAsync` and `map.asyncIterable` take a mapper that gives a promise or a plain value of another type. Their second type parameter is now what the mapper returns, `Promise<string>` for an async one. `flatMapAsync` and `flatMap.asyncIterable` take a mapper that gives lists of different types, or a promise of one: there, the type parameter is the list.
  - `concat.asyncIterables` gives what a promise in a sync iterable resolves to, and is typed so.
  - `sortBy` and `sortByAsync` take a rank that may be `undefined` with each method. It comes last.
  - The `.iterable` forms that are lazy, and `concat.iterables`, are typed as an `IteratorObject`: `map.iterable(values, f).toArray()` compiles.
  - `sort`, `sortBy`, `sortByAsync`, `sortKeys`, `reverse` and `concat` leave the symbol keys of an object out of their type, as they do of the result.

  `mapAsync.iterable`, `filterAsync.iterable` and `flatMapAsync.iterable` hand the callback a promise in the iterable as it is, as their type says. They handed over what it resolves to.

  The async forms:

  - `filterAsync`, `mapAsync`, `flatMapAsync`, `forEachAsync`, `reduceAsync` and `sortByAsync` run for what the collection holds at the call. An array changed meanwhile gave wrong values, and a callback that added to it kept `forEachAsync` going. `filterAsync` of a subclass of Array gives a plain array, as the others do.
  - `forEachAsync.iterable` reads a value only when its callback can start, and closes the iterable after `ctx.stop()` or an error. It read all of it first, so an endless one never returned.
  - `mapAsync` and `mapKeysAsync` of a Map or an object, and `flatMapAsync`, start no mapper after one that throws synchronously.
  - `concurrency: Infinity` is no limit. It threw a RangeError.
  - `sortBy.asyncIterable` takes the keys of `sortBy`: several, the name of a property, and a selector that may give a promise. `sortBy.asyncIterable(stream, rank, { numeric: true })` is now `sortBy.asyncIterable(stream, { by: rank, numeric: true })`. The types `SortKey` and `SortKeys` have a second parameter for it, `false` when left out.

  The edges:

  - `sort` and `sortKeys` with a comparator put `undefined` last in a Map and an object too, and do not hand it to the comparator. The result was not sorted.
  - `findIndices` visits a hole, as `undefined`, as `findIndices.iterable` and the native `findIndex` do, and gives a plain array for a subclass of Array.
  - `flatMap` and `flatMapAsync`, with their forms, take a string that the mapper gives as one value, as the native `flatMap` does: `flatMap(['ab'], (v) => v)` is `['ab']`, no longer `['a', 'b']`. For the characters, give `[...v]`.
  - `toObject` says what was given where it is no iterable.
  - The error for a string, `null`, `undefined`, a number, and an object that is only like a Map or a Set, such as a `URLSearchParams`, says what was given and what to do.

### Patch Changes

- 5b6cded: The TSDoc names no other code and holds no `@param`: what is said about a parameter is on the parameter. No behaviour changes.
- ee0f802: The examples in the TSDoc are written from files that are run before each release, so they work as shown. One whose use is obvious is gone. No behaviour changes.
- 4324073: Each subpath of the package is a file of its own, where every one was the whole package in one file. A bundler that is given one function now takes that function and what it uses: from `@bemoje/iter`, esbuild takes 0.9 KB for `toObject`, minified, where it took the whole package, 11 KB. In node, an import of a subpath loads only the files it needs.

  - An import of the package itself (`@bemoje/iter`) loads every one of those files, so in node it takes longer than it did, about 0.4 ms a file on Windows: 30 ms in place of 3 ms for `@bemoje/iter`, 27 in place of 14 for `@bemoje/is`. An import of a subpath takes 3 to 5 ms for either. Where start time counts, import the subpaths.
  - Code and state that functions share still load once, whichever way they are imported.
  - A subpath exports only its own name: `import { filter } from '@bemoje/iter/map'`, which worked, now fails. Import each name from its own subpath, or from the package.
  - The README lists the types of the package too.

- cee97c6: The README is corrected where it did not match the package.
- Updated dependencies [5b6cded]
- Updated dependencies [ee0f802]
- Updated dependencies [4324073]
- Updated dependencies [cee97c6]
- Updated dependencies [65c36c0]
  - @bemoje/types@6.0.0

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
