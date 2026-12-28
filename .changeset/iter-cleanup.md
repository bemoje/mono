---
'@bemoje/iter': major
---

New:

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
