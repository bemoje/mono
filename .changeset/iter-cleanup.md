---
'@bemoje/iter': major
---

New `countValues`: a Map of how often each value of an iterable occurs, in the order the values are first seen.

The array and map packages are gone, and this is where their functions on collections went:

- `countUniques` is `countValues`, not sorted: for the most first, `sort(countValues(values), (a, b) => b - a)`.
- `arrFindIndices(array, predicate)` and `arrIndicesOf(array, value)` are `findIndices`, which skips holes: `findIndices(array, (v) => v === value)`.
- `arrSortNumeric(array)` is `sortBy(array, { by: (v) => v, numeric: true })`. It returns a copy, and `NaN` goes last.
- `sortByKeys`, `sortByValues` and `mapReverse` are `sortKeys`, `sort` and `reverse`, and `mapSort(map, compare)` is `new Map(sort.iterable(map, compare))`. They return a new Map and leave the one given as it is.
- The methods of `ExtMap` are the functions of this package on a plain Map, and `getOrDefault` is `getOrInsertComputed` of `@bemoje/object`.
- `entriesArray(map)`, `keysArray(map)`, `valuesArray(map)` and `toMap(map)` are `[...map]`, `[...map.keys()]`, `[...map.values()]` and `new Map(map)`. `mapUpdate(map, key, update)` is `map.set(key, update(map.get(key)))`, and `mapLoad` a loop of `map.set`.
- What is not named here or in the changelogs of `@bemoje/object`, `@bemoje/table`, `@bemoje/md` and `@bemoje/decorators` has no replacement, such as `arrTableToCsv` and `isGenericMap`.

The nine async searches are gone: `everyAsync`, `someAsync`, `findAsync`, `findLastAsync`, `findIndexAsync`, `findLastIndexAsync`, `findIndicesAsync`, `findKeyAsync` and `findLastKeyAsync`, and the `.iterable` forms of the first three. `every.asyncIterable`, `some.asyncIterable`, `find.asyncIterable` and `findIndices.asyncIterable` stay. Use instead:

- One at a time, stopping at the answer: a `for` loop with an `await`, `for (const value of values) if (await isValid(value)) return value`.
- All at once: `mapAsync`, then the sync search. `const holds = await mapAsync(values, isValid)`, then `holds.some(Boolean)`, `holds.every(Boolean)`, `holds.indexOf(true)` or `values.find((_, index) => holds[index])`. For a Map or an object, `findKey(await mapAsync(map, isValid), Boolean)`.

Also different:

- `filter.iterable` and `map.iterable` give the native iterator helpers: the iterable is opened when they are called, no longer at the first read. Its values are still read one at a time, as they are asked for.
- `reduce.iterable` of an empty input with no first value throws the native `TypeError`, with its message.
- `reduce`, `reduceRight` and their `Async` forms read a Set by its iterator, as `filter` and `map` do, no longer by `entries()`: this differs only for a subclass that has an iterator of its own.
- `sort` of a Map or an object with no comparator throws for a value that has no string (`Object.create(null)`) also when it is the only one.
- An error names the function right when the code is minified.
