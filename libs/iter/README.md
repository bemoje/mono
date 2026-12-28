# @bemoje/iter

Typed filter, map, reduce, sort, find, flatMap and more for arrays, objects, Maps, Sets and iterables, sync and async.

[![TypeScript](https://img.shields.io/badge/TypeScript-5-blue)](https://www.typescriptlang.org/) [![Module](https://img.shields.io/badge/Module-ESM-yellow)](https://nodejs.org/api/esm.html)

## Exports

<!-- EXPORTS_START generated, overwritten -->

- [**commonKeys**](./src/commonKeys.ts): The keys that every object has, in the order of the first one, typed as `CommonKeys`. For an array of plain objects.
- [**concat**](./src/concat.ts): One new collection of several of one kind. A later key is over an earlier one. Collections of different element types give the union. For an array, a Map, a Set or a plain object. `concat.iterables` and `concat.asyncIterables` take those.
- [**countValues**](./src/countValues.ts): How often each value occurs in an iterable, the values in the order they are first seen. Values are the same as they are for a Map: objects by reference, `NaN` equal to `NaN`.
- [**entriesOf**](./src/entriesOf.ts): The `[key, value]` pairs in an array, as `Object.entries`, each key typed with the value it has, so that the key narrows the value. For a Map or a plain object.
- [**every**](./src/every.ts): Whether the predicate holds for every value. For an array, a Map, a Set or a plain object. `every.iterable` and `every.asyncIterable` take those.
- [**filter**](./src/filter.ts): Keeps what the predicate holds for. A type guard narrows. For an array, a Map, a Set or a plain object. `filter.iterable` and `filter.asyncIterable` take those.
- [**filterAsync**](./src/filterAsync.ts): Keeps what the awaited predicate holds for, in the order of the input. For an array, a Map, a Set or a plain object. `filterAsync.iterable` takes that.
- [**filterKeys**](./src/filterKeys.ts): Keeps the entries whose key the predicate holds for. A type guard narrows the keys. For a Map or a plain object.
- [**filterKeysAsync**](./src/filterKeysAsync.ts): Keeps the entries whose key the awaited predicate holds for. For a Map or a plain object.
- [**find**](./src/find.ts): The first value the predicate holds for, or `undefined`. A type guard narrows. For an array, a Map, a Set or a plain object. `find.iterable` and `find.asyncIterable` take those.
- [**findIndex**](./src/findIndex.ts): The first index the predicate holds for, or `-1`. For an array. `findIndex.iterable` and `findIndex.asyncIterable` take those.
- [**findIndices**](./src/findIndices.ts): Every index the predicate holds for, ascending, or `[]`. For an array. `findIndices.iterable` and `findIndices.asyncIterable` take those.
- [**findKey**](./src/findKey.ts): The first key whose value the predicate holds for, or `undefined`. For a Map or a plain object.
- [**findLast**](./src/findLast.ts): The last value the predicate holds for, or `undefined`. A type guard narrows. For an array, a Map, a Set or a plain object.
- [**findLastKey**](./src/findLastKey.ts): The last key whose value the predicate holds for, or `undefined`. For a Map or a plain object.
- [**flatMap**](./src/flatMap.ts): A new collection of everything the mapper gives for each value: pairs for a Map and an object. For an array, a Map, a Set or a plain object. `flatMap.iterable` and `flatMap.asyncIterable` take those.
- [**flatMapAsync**](./src/flatMapAsync.ts): A new collection of everything the awaited mapper gives for each value: pairs for a Map and an object. For an array, a Map, a Set or a plain object. `flatMapAsync.iterable` takes that.
- [**forEach**](./src/forEach.ts): Calls the callback for each value. For an array, a Map, a Set or a plain object. `forEach.iterable` and `forEach.asyncIterable` take those.
- [**forEachAsync**](./src/forEachAsync.ts): Calls the awaited callback for each value. `ctx.stop()` keeps further ones from starting. For an array, a Map, a Set or a plain object. `forEachAsync.iterable` takes that.
- [**hasDuplicates**](./src/hasDuplicates.ts): Whether a value occurs more than once. Values are the same as they are for a Set: objects by reference, `NaN` equal to `NaN`. For an array. `hasDuplicates.iterable` takes that.
- [**indexOf**](./src/indexOf.ts): The index of the first value that is `===` the value, or `-1`, as `Array.prototype.indexOf`. For an array. `indexOf.iterable` and `indexOf.asyncIterable` take those.
- [**keyOf**](./src/keyOf.ts): The first key that holds the value, or `undefined`. For a Map or a plain object.
- [**keysOf**](./src/keysOf.ts): The keys in an array, as `Object.keys`, typed as the keys of the object: a number key as its string. For a Map or a plain object.
- [**lastKeyOf**](./src/lastKeyOf.ts): The last key that holds the value, or `undefined`. For a Map or a plain object.
- [**map**](./src/map.ts): A new collection of the same kind, each value what the mapper gives. For an array, a Map, a Set or a plain object. `map.iterable` and `map.asyncIterable` take those.
- [**mapAsync**](./src/mapAsync.ts): A new collection of the same kind, each value what the awaited mapper gives. For an array, a Map, a Set or a plain object. `mapAsync.iterable` takes that.
- [**mapKeys**](./src/mapKeys.ts): A new collection with the keys the mapper gives, the values kept. For a Map or a plain object.
- [**mapKeysAsync**](./src/mapKeysAsync.ts): A new collection with the keys the awaited mapper gives, the values kept. For a Map or a plain object.
- [**reduce**](./src/reduce.ts): Reduces to one value, with a first value or none, as `Array.prototype.reduce`. For an array, a Map, a Set or a plain object. `reduce.iterable` and `reduce.asyncIterable` take those.
- [**reduceAsync**](./src/reduceAsync.ts): Reduces to one value with an awaited reducer, one step after another. For an array, a Map, a Set or a plain object. `reduceAsync.iterable` takes that.
- [**reduceRight**](./src/reduceRight.ts): Reduces to one value from the last to the first, as `Array.prototype.reduceRight`. For an array, a Map, a Set or a plain object.
- [**reduceRightAsync**](./src/reduceRightAsync.ts): Reduces to one value from the last to the first with an awaited reducer. For an array, a Map, a Set or a plain object.
- [**reverse**](./src/reverse.ts): A new collection in the opposite order. For an array, a Map, a Set or a plain object. `reverse.iterable` and `reverse.asyncIterable` take those.
- [**some**](./src/some.ts): Whether the predicate holds for any value. For an array, a Map, a Set or a plain object. `some.iterable` and `some.asyncIterable` take those.
- [**sort**](./src/sort.ts): A new collection in the order of the comparator, or as `toSorted` with none, by the strings of the values: a number, a bigint, a Date or an object needs a comparator. For an array, a Map, a Set or a plain object. `sort.iterable` and `sort.asyncIterable` take those.
- [**sortBy**](./src/sortBy.ts): A new collection in the order of what the selectors give for each value: a later one orders the values that the earlier ones rank the same. A key is a selector or the name of a property of the value (`'name'`), alone or as `by` of `{ by, descending, numeric, natural, locale }`. With no method the ranks are compared by their strings, as `toSorted` does; `numeric` compares numbers, bigints and Dates by value, `natural` puts 'file2' before 'file10', `locale` compares strings as a locale does. For an array, a Map, a Set or a plain object. `sortBy.iterable` takes that, and `sortBy.asyncIterable` with one selector and an order.
- [**sortByAsync**](./src/sortByAsync.ts): A new collection in the order of what the awaited selector gives for each value, the ranks compared as the options say: with no method by their strings, as `toSorted` does, or `numeric`, `natural`, `locale`, each `descending` or not. For an array, a Map, a Set or a plain object. `sortByAsync.iterable` takes that.
- [**sortKeys**](./src/sortKeys.ts): A new collection in the order of its keys, by the comparator, or by their strings with none: a Map whose keys are numbers, bigints, Dates or objects needs a comparator. For a Map or a plain object.
- [**sortedInsertionIndex**](./src/sortedInsertionIndex.ts): The index at which a value goes into a sorted array to keep it sorted, after the values equal to it: a binary search. The array is in the order that `sort` gives with the same comparator, or with none: `undefined` last, and a number, a bigint, a Date or an object needs a comparator. For an array.
- [**swap**](./src/swap.ts): A new array with the values at two indices swapped. For an array. Throws a RangeError for an index that is not in it: no index counts from the end.
- [**toObject**](./src/toObject.ts): An object of the pairs, a later key over an earlier one. Each key is an own key: a `__proto__` key never sets the prototype.
- [**uniqueKeys**](./src/uniqueKeys.ts): The keys that any of the objects has, each once, as first seen, typed as `AllKeys`. For an array of plain objects.
- [**valuesOf**](./src/valuesOf.ts): The values in an array, as `Object.values`, typed as the values of the object. For a Map or a plain object.

<!-- EXPORTS_END -->

## Installation

```bash
npm install @bemoje/iter
```

## Usage

One function for each helper takes an array, a Map, a Set or a plain object, and gives the same kind back: `filter`, `map`, `reduce`, `sort`, `sortBy`, `find`, `every`, `flatMap`, `concat` and the rest. A plain object is one whose prototype is `Object.prototype` or `null`: a Promise, a Date, a function and any other instance of a class throw a TypeError, as does `process.env`: give `{ ...process.env }`. An `Async` form awaits the callback: `filterAsync`, `filterKeysAsync`, `mapAsync`, `mapKeysAsync`, `flatMapAsync`, `forEachAsync`, `reduceAsync`, `reduceRightAsync`, `sortByAsync`. A search has none: use a `for` loop with an `await`, or `mapAsync` and then the search. `filterKeys`, `mapKeys`, `sortKeys`, `keyOf`, `lastKeyOf`, `findKey` and `findLastKey` work on the keys of a Map or an object, and `keysOf`, `valuesOf` and `entriesOf` give what it holds in an array. A callback gets what the native method of its container gives: `(value, index, array)`, `(value, key, map)`, `(value, key, set)`, `(value, key, object)`.

`swap`, `hasDuplicates`, `sortedInsertionIndex` and the `findIndex`, `findIndices` and `indexOf` searches are for an array, and `commonKeys` and `uniqueKeys` give the keys of an array of objects.

`sort` and `sortedInsertionIndex` need a comparator for numbers, bigints, Dates and objects, `sortKeys` for a Map with such keys, and `sortBy` needs `numeric` for the first three: with none, they would be compared by their strings, as `toSorted` does.

Any other iterable has a form of its own on the helper, since its type cannot tell it from an array, a Map or a Set: `map.iterable` for an Iterable (lazy where it can be), `map.asyncIterable` for an AsyncIterable. The property says what is read; `Async` in the name says the callback is awaited: `mapAsync.iterable` reads an ordinary iterable with an awaited mapper. Handing an iterable to `map` itself does not compile.

```ts
import { commonKeys } from '@bemoje/iter/commonKeys'
import { countValues } from '@bemoje/iter/countValues'
import { entriesOf } from '@bemoje/iter/entriesOf'
import { filter } from '@bemoje/iter/filter'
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
