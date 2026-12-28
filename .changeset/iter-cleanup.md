---
'@bemoje/iter': minor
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
