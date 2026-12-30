# @bemoje/iter

Typed filter, map, reduce, sort, find, flatMap and more for arrays, objects, Maps, Sets and iterables, sync and async.

[![TypeScript](https://img.shields.io/badge/TypeScript-6-blue)](https://www.typescriptlang.org/) [![Module](https://img.shields.io/badge/Module-ESM-yellow)](https://nodejs.org/api/esm.html)

## Exports

<!-- EXPORTS_START generated, overwritten -->

- [**commonKeys**](./src/commonKeys.ts): The keys that every object has, in the order of the first one, typed as the keys their types share. For an array of plain objects.
- [**concat**](./src/concat.ts): One new collection of several of one kind. A later key is over an earlier one. Collections of different element types give the union. For an array, a Map, a Set or a plain object, whose symbol keys are left out. It has forms for several iterables and for several async iterables.
- [**countValues**](./src/countValues.ts): How often each value occurs in an iterable, the values in the order they are first seen. Values are the same as they are for a Map: objects by reference, `NaN` equal to `NaN`. A string is read by code points.
- [**entriesOf**](./src/entriesOf.ts): The `[key, value]` pairs in an array, as `Object.entries`, each key typed with the value it has, so that the key narrows the value. For a Map or a plain object.
- [**every**](./src/every.ts): Whether the predicate holds for every value. For an array, a Map, a Set or a plain object. It has a form for an iterable and one for an async iterable.
- [**filter**](./src/filter.ts): Keeps what the predicate holds for. A type guard narrows. For an array, a Map, a Set or a plain object, whose symbol keys are left out. Its forms for an iterable and an async iterable are lazy, one value at a time.
- [**filterAsync**](./src/filterAsync.ts): Keeps what the awaited predicate holds for, in the order of the input. With no concurrency limit all start at once, so a stop called after an `await` stops nothing. For an array, a Map, a Set or a plain object, whose symbol keys are left out. Its form for an iterable is lazy, one at a time.
- [**filterKeys**](./src/filterKeys.ts): Keeps the entries whose key the predicate holds for. A type guard narrows the keys. For a Map or a plain object, whose symbol keys are left out.
- [**filterKeysAsync**](./src/filterKeysAsync.ts): Keeps the entries whose key the awaited predicate holds for. With no concurrency limit all start at once, so a stop called after an `await` stops nothing. For a Map or a plain object, whose symbol keys are left out.
- [**find**](./src/find.ts): The first value the predicate holds for, or `undefined`. A type guard narrows. For an array, a Map, a Set or a plain object. It has a form for an iterable and one for an async iterable.
- [**findIndex**](./src/findIndex.ts): The first index the predicate holds for, or `-1`. For an array. It has a form for an iterable and one for an async iterable.
- [**findIndices**](./src/findIndices.ts): Every index the predicate holds for, ascending, or `[]`. A hole is visited, as `undefined`. For an array. Its forms for an iterable and an async iterable are lazy, one value at a time.
- [**findKey**](./src/findKey.ts): The first key whose value the predicate holds for, or `undefined`. For a Map or a plain object.
- [**findLast**](./src/findLast.ts): The last value the predicate holds for, or `undefined`. A type guard narrows. For an array, a Map, a Set or a plain object.
- [**findLastKey**](./src/findLastKey.ts): The last key whose value the predicate holds for, or `undefined`. For a Map or a plain object.
- [**flatMap**](./src/flatMap.ts): A new collection of everything the mapper gives for each value: pairs for a Map and an object. A string that it gives is one value. For an array, a Map, a Set or a plain object, whose symbol keys are left out. Its forms for an iterable and an async iterable are lazy, one value at a time.
- [**flatMapAsync**](./src/flatMapAsync.ts): A new collection of everything the awaited mapper gives for each value: pairs for a Map and an object. A string that it gives is one value. For an array, a Map, a Set or a plain object, whose symbol keys are left out. Its form for an iterable is lazy, one at a time.
- [**forEach**](./src/forEach.ts): Calls the callback for each value. For an array, a Map, a Set or a plain object. It has a form for an iterable and one for an async iterable.
- [**forEachAsync**](./src/forEachAsync.ts): Calls the awaited callback for each value. A callback can call for a stop, which keeps further ones from starting: with no concurrency limit all start at once, so after an `await` it stops nothing. For an array, a Map, a Set or a plain object. Its form for an iterable reads a value only when its callback can start.
- [**hasDuplicates**](./src/hasDuplicates.ts): Whether a value occurs more than once. Values are the same as they are for a Set: objects by reference, `NaN` equal to `NaN`. For an array. It has a form for an iterable.
- [**indexOf**](./src/indexOf.ts): The index of the first value that is `===` the value, or `-1`, as `Array.prototype.indexOf`. For an array. It has a form for an iterable and one for an async iterable.
- [**keyOf**](./src/keyOf.ts): The first key that holds the value, compared with `===`, or `undefined`. For a Map or a plain object.
- [**keysOf**](./src/keysOf.ts): The keys in an array, as `Object.keys`, typed as the keys of the object: a number key as its string. For a Map or a plain object.
- [**lastKeyOf**](./src/lastKeyOf.ts): The last key that holds the value, compared with `===`, or `undefined`. For a Map or a plain object.
- [**map**](./src/map.ts): A new collection of the same kind, each value what the mapper gives. For an array, a Map, a Set or a plain object, whose symbol keys are left out. Its forms for an iterable and an async iterable are lazy, one value at a time.
- [**mapAsync**](./src/mapAsync.ts): A new collection of the same kind, each value what the awaited mapper gives. For an array, a Map, a Set or a plain object, whose symbol keys are left out. Its form for an iterable is lazy, one at a time.
- [**mapKeys**](./src/mapKeys.ts): A new collection with the keys the mapper gives, the values kept: of equal keys the last one wins. For a Map or a plain object, whose symbol keys are left out.
- [**mapKeysAsync**](./src/mapKeysAsync.ts): A new collection with the keys the awaited mapper gives, the values kept: of equal keys the last one wins. For a Map or a plain object, whose symbol keys are left out.
- [**reduce**](./src/reduce.ts): Reduces to one value, with a first value or none, as `Array.prototype.reduce`. For an array, a Map, a Set or a plain object. It has a form for an iterable and one for an async iterable.
- [**reduceAsync**](./src/reduceAsync.ts): Reduces to one value with an awaited reducer, one step after another. For an array, a Map, a Set or a plain object. It has a form for an iterable.
- [**reduceRight**](./src/reduceRight.ts): Reduces to one value from the last to the first, as `Array.prototype.reduceRight`. For an array, a Map, a Set or a plain object.
- [**reduceRightAsync**](./src/reduceRightAsync.ts): Reduces to one value from the last to the first with an awaited reducer. For an array, a Map, a Set or a plain object.
- [**reverse**](./src/reverse.ts): A new collection in the opposite order. The whole-number keys of an object stay first, ascending: the language puts them there. For an array, a Map, a Set or a plain object, whose symbol keys are left out. It has a form for an iterable and one for an async iterable.
- [**some**](./src/some.ts): Whether the predicate holds for any value. For an array, a Map, a Set or a plain object. It has a form for an iterable and one for an async iterable.
- [**sort**](./src/sort.ts): A new collection in the order of the comparator, or as `Array.prototype.toSorted` with none, by the strings of the values: a number, a bigint, a Date or an object needs a comparator. `undefined` comes last. The whole-number keys of an object stay first, ascending: the language puts them there. For an array, a Map, a Set or a plain object, whose symbol keys are left out. It has a form for an iterable and one for an async iterable.
- [**sortBy**](./src/sortBy.ts): A new collection in the order of what the keys give for each value, a later one for what the earlier ones rank the same: a selector or the name of a property, compared as the order of each key says. The whole-number keys of an object stay first, ascending: the language puts them there. For an array, a Map, a Set or a plain object, whose symbol keys are left out. It has a form for an iterable and one for an async iterable, which awaits the selectors.
- [**sortByAsync**](./src/sortByAsync.ts): A new collection in the order of what the awaited selector gives for each value, compared as the options say. The whole-number keys of an object stay first, ascending: the language puts them there. For an array, a Map, a Set or a plain object, whose symbol keys are left out. It has a form for an iterable.
- [**sortKeys**](./src/sortKeys.ts): A new collection in the order of its keys, by the comparator, or by their strings with none: a Map whose keys are numbers, bigints, Dates or objects needs a comparator. The whole-number keys of an object stay first, ascending: the language puts them there. For a Map or a plain object, whose symbol keys are left out.
- [**sortedInsertionIndex**](./src/sortedInsertionIndex.ts): The index at which a value goes into a sorted array to keep it sorted, after the values equal to it: a binary search. The array is in the order that a sort with the same comparator gives, or with none: `undefined` last, and a number, a bigint, a Date or an object needs a comparator. For an array.
- [**swap**](./src/swap.ts): A new array with the values at two indices swapped. For an array. Throws a RangeError for an index that is not in it: no index counts from the end.
- [**toObject**](./src/toObject.ts): An object of the pairs, a later key over an earlier one. Each key is an own key: a `'__proto__'` key never sets the prototype.
- [**uniqueKeys**](./src/uniqueKeys.ts): The keys that any of the objects has, each once, as first seen, typed as the keys of all their types. For an array of plain objects.
- [**valuesOf**](./src/valuesOf.ts): The values in an array, as `Object.values`, typed as the values of the object. For a Map or a plain object.

Types:

- [**AsyncSortOptions**](./src/types/AsyncSortOptions.ts): The options of a sort by an awaited selector: how the ranks are ordered, and how many selectors run at once.
- [**RankOf**](./src/types/RankOf.ts): What a selector gives for the method of an order: a number, bigint or Date when numeric, a string when natural or with a locale, and with no method a value that is ordered by its string. `undefined` comes last by each.
- [**SortKey**](./src/types/SortKey.ts): One key of a sort: a selector, or the name of a property of the value ('name' is `(value) => value.name`), alone or in an object with how its ranks are ordered. A number, a bigint or a Date needs the numeric method. The name of a property needs a value whose type is known: in a function that is generic in it, use a selector. `IsAwaited`: what the key gives may be a promise, as for a sort of an async iterable.
- [**SortKeys**](./src/types/SortKeys.ts): The keys of a sort, at least one. A later key orders the values that the earlier ones rank the same. `IsAwaited`: what a key gives may be a promise.
- [**SortOrder**](./src/types/SortOrder.ts): How the ranks of a sort key are ordered. With no method, by their strings, as `Array.prototype.toSorted` does with no comparator: not for numbers, bigints and Dates. Numeric: those by value. For ranks that are strings: natural orders a run of digits by its value ('file2' before 'file10'), and locale compares as that locale does (`true`: the one of the machine). Descending turns the order around.
- [**Sortable**](./src/types/Sortable.ts): What a sort orders with no comparator, and a sort key with no method: by its string, as `Array.prototype.toSorted` does. Not a number, a bigint or a Date, whose strings are in another order, and not an object, whose string says nothing of it.

<!-- EXPORTS_END -->

## Installation

```bash
npm install @bemoje/iter
```

## Usage

One function for each helper takes an array, a Map, a Set or a plain object, and gives the same kind back.

| Function                                                                                                                                                  | Array | Map | Set | Object | `.iterable`  | `.asyncIterable`  |
| --------------------------------------------------------------------------------------------------------------------------------------------------------- | :---: | :-: | :-: | :----: | :----------: | :---------------: |
| `every`, `filter`, `find`, `flatMap`, `forEach`, `map`, `reduce`, `reverse`, `some`, `sort`, `sortBy`                                                     |  yes  | yes | yes |  yes   |     yes      |        yes        |
| `concat`                                                                                                                                                  |  yes  | yes | yes |  yes   | `.iterables` | `.asyncIterables` |
| `filterAsync`, `flatMapAsync`, `forEachAsync`, `mapAsync`, `reduceAsync`, `sortByAsync`                                                                   |  yes  | yes | yes |  yes   |     yes      |                   |
| `findLast`, `reduceRight`, `reduceRightAsync`                                                                                                             |  yes  | yes | yes |  yes   |              |                   |
| `entriesOf`, `filterKeys`, `filterKeysAsync`, `findKey`, `findLastKey`, `keyOf`, `keysOf`, `lastKeyOf`, `mapKeys`, `mapKeysAsync`, `sortKeys`, `valuesOf` |       | yes |     |  yes   |              |                   |
| `findIndex`, `findIndices`, `indexOf`                                                                                                                     |  yes  |     |     |        |     yes      |        yes        |
| `hasDuplicates`                                                                                                                                           |  yes  |     |     |        |     yes      |                   |
| `commonKeys`, `sortedInsertionIndex`, `swap`, `uniqueKeys`                                                                                                |  yes  |     |     |        |              |                   |

`countValues` and `toObject` take any iterable themselves, `countValues` a string too, by code points.

- **A callback** gets what the native method of its container gives: `(value, index, array)`, `(value, key, map)`, `(value, key, set)`, `(value, key, object)`. A `Keys` function gives it the key first.
- **A plain object** is one whose prototype is `Object.prototype` or `null`: a Promise, a Date, a function and any other instance of a class throw a TypeError, as does `process.env`: give `{ ...process.env }`. Its symbol keys are left out.
- **What is only like a Map or a Set**, such as a `URLSearchParams`, compiles and throws: give `new Map(params)`.
- **Any other iterable** goes to a form on the helper: `map.iterable` for an Iterable, `map.asyncIterable` for an AsyncIterable, lazy where it can be. Handing it to `map` itself does not compile, and throws.
- **A string** is taken by no function of the table itself: give it to an `.iterable` form, which reads it by code points, and join what comes back: `reverse.iterable('abc').join('')`.
- **Awaiting**: an `Async` function awaits its callback, and so does each `.asyncIterable` form, but for the comparator of `sort.asyncIterable`. A search has no `Async` function: use a `for` loop with an `await`, or `mapAsync` and then the search.
- **How many at once**: an `Async` function starts all callbacks at once, or at most `concurrency`, for what the collection holds at the call. `reduceAsync`, `reduceRightAsync` and the forms `filterAsync.iterable`, `flatMapAsync.iterable`, `mapAsync.iterable` and each `.asyncIterable` but that of `sortBy` run one at a time.
- **Ordering**: `sort` and `sortedInsertionIndex` need a comparator for numbers, bigints, Dates and objects, `sortKeys` for a Map with such keys, and `sortBy` needs `numeric` for the first three: with none, they would be compared by their strings, as `toSorted` does. `undefined` comes last. The whole-number keys of an object stay first, as the language orders them.
- **Left to native**: what would only repeat a method of an array and has no use for another collection, such as `findLastIndex`, `lastIndexOf`, `slice` and `join`.

There is no `mapEntries`: `flatMap` of an object, with a mapper that gives pairs, is it.

```ts
import { commonKeys } from '@bemoje/iter/commonKeys'
import { countValues } from '@bemoje/iter/countValues'
import { entriesOf } from '@bemoje/iter/entriesOf'
import { filter } from '@bemoje/iter/filter'
import { flatMap } from '@bemoje/iter/flatMap'
import { forEachAsync } from '@bemoje/iter/forEachAsync'
import { map } from '@bemoje/iter/map'
import { mapAsync } from '@bemoje/iter/mapAsync'
import { sortBy } from '@bemoje/iter/sortBy'
import { sortedInsertionIndex } from '@bemoje/iter/sortedInsertionIndex'
import { swap } from '@bemoje/iter/swap'
import { uniqueKeys } from '@bemoje/iter/uniqueKeys'

const ages = new Map([
  ['ann', 31],
  ['bo', 7],
])
filter(ages, (age) => age >= 18) // Map { 'ann' => 31 }
sortBy(ages, { by: (age) => age, numeric: true }) // Map { 'bo' => 7, 'ann' => 31 }
map({ a: 1, b: 2 }, (value) => value * 10) // { a: 10, b: 20 }
map(new Set([1, 2]), (value) => value * 10) // Set { 10, 20 }
flatMap({ a: 1 }, (value, key) => [[`${key}!`, value * 10]]) // { 'a!': 10 }
entriesOf({ a: 1, b: 'x' }) // [['a', 1], ['b', 'x']], typed (['a', number] | ['b', string])[]
countValues('banana') // Map { 'b' => 1, 'a' => 3, 'n' => 2 }, of any iterable
swap(['a', 'b', 'c'], 0, 2) // ['c', 'b', 'a'], a copy
sortedInsertionIndex(['a', 'c'], 'b') // 1
commonKeys([{ a: 1, b: 2 }, { b: 3 }]) // ['b']
uniqueKeys([{ a: 1, b: 2 }, { b: 3 }]) // ['a', 'b']
map.iterable(lines(), (line) => line.trim()) // lazy, for any iterable
filter.asyncIterable(stream, (chunk) => chunk.length > 0) // lazy, for a stream

// An async callback may give a promise; concurrency caps how many run at once
await mapAsync(urls, fetchText, { concurrency: 4 })

// ctx.stop() starts no further callback
await forEachAsync(
  jobs,
  async (job, index, jobs, ctx) => {
    if ((await job.run()) === 'fatal') ctx.stop()
  },
  { concurrency: 1 }
)
```
