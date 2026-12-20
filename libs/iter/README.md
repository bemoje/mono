# @bemoje/iter

Typed filter, map, reduce, sort, find, flatMap and more for arrays, entries, objects, Maps, Sets and iterables, sync and async.

[![TypeScript](https://img.shields.io/badge/TypeScript-5-blue)](https://www.typescriptlang.org/) [![Module](https://img.shields.io/badge/Module-ESM-yellow)](https://nodejs.org/api/esm.html)

## Exports

<!-- EXPORTS_START generated, overwritten -->

- [**concatAsyncIterable**](./src/concatAsyncIterable.ts): The values of each, sync or async, one after another, lazily, one at a time as they are asked for.
- [**concatIterable**](./src/concatIterable.ts): The values of each, one after another, lazily.
- [**concatMap**](./src/concatMap.ts): The entries of each, one after another. A later key is over an earlier one, and keeps the earlier one's place.
- [**concatObject**](./src/concatObject.ts): The own string-keyed properties of each, one after another, in a new object. A later key is over an earlier one, and keeps the earlier one's place. Keys that look like whole numbers still come first, in rising order: the language orders them so. Typed `A & B`, as `Object.assign`: a key both have with different types is `never`.
- [**everyArrayAsync**](./src/everyArrayAsync.ts): Whether the predicate holds for every value; `true` for none at all. Predicates start in index order and none starts once one gives `false`; with no `concurrency` all start at once.
- [**everyAsyncIterable**](./src/everyAsyncIterable.ts): Whether the predicate holds for every value, one at a time; reads no further once one gives `false`.
- [**everyEntries**](./src/everyEntries.ts): Whether the predicate holds for every value; `true` for none at all.
- [**everyEntriesAsync**](./src/everyEntriesAsync.ts): Whether the predicate holds for every value. Concurrency as in `everyArrayAsync`.
- [**everyIterable**](./src/everyIterable.ts): Whether the predicate holds for every value; `true` for none at all.
- [**everyIterableAsync**](./src/everyIterableAsync.ts): Whether the predicate holds for every value. Reads the whole input first; concurrency as in `everyArrayAsync`.
- [**everyMap**](./src/everyMap.ts): Whether the predicate holds for every value; `true` for none at all.
- [**everyMapAsync**](./src/everyMapAsync.ts): Whether the predicate holds for every value. Concurrency as in `everyArrayAsync`.
- [**everyObject**](./src/everyObject.ts): Whether the predicate holds for every own string-keyed property; `true` for none at all.
- [**everyObjectAsync**](./src/everyObjectAsync.ts): Whether the predicate holds for every own string-keyed property. Concurrency as in `everyArrayAsync`.
- [**everySet**](./src/everySet.ts): Whether the predicate holds for every value; `true` for none at all.
- [**everySetAsync**](./src/everySetAsync.ts): Whether the predicate holds for every value. Concurrency as in `everyArrayAsync`.
- [**filterArrayAsync**](./src/filterArrayAsync.ts): Keeps the values the predicate holds for, in order. After `ctx.stop()` no predicate starts; with no `concurrency` all have started at once, so it holds only when called before the predicate's first `await`.
- [**filterAsyncIterable**](./src/filterAsyncIterable.ts): Keeps the values the predicate holds for, lazily, one at a time as they are asked for. A type guard narrows them.
- [**filterEntries**](./src/filterEntries.ts): Keeps the pairs whose value the predicate holds for. A type guard narrows the values.
- [**filterEntriesAsync**](./src/filterEntriesAsync.ts): Keeps the pairs whose value the predicate holds for, in order. `ctx.stop()` as in `filterArrayAsync`.
- [**filterEntriesKeys**](./src/filterEntriesKeys.ts): Keeps the pairs whose key the predicate holds for. A type guard narrows the keys.
- [**filterEntriesKeysAsync**](./src/filterEntriesKeysAsync.ts): Keeps the pairs whose key the predicate holds for, in order. `ctx.stop()` as in `filterArrayAsync`.
- [**filterIterable**](./src/filterIterable.ts): Keeps the values the predicate holds for, lazily. A type guard narrows them.
- [**filterIterableAsync**](./src/filterIterableAsync.ts): Keeps the values the predicate holds for, lazily, one at a time as they are asked for.
- [**filterMap**](./src/filterMap.ts): Keeps the entries whose value the predicate holds for. A type guard narrows the values.
- [**filterMapAsync**](./src/filterMapAsync.ts): Keeps the entries whose value the predicate holds for, in order. `ctx.stop()` as in `filterArrayAsync`.
- [**filterMapKeys**](./src/filterMapKeys.ts): Keeps the entries whose key the predicate holds for. A type guard narrows the keys.
- [**filterMapKeysAsync**](./src/filterMapKeysAsync.ts): Keeps the entries whose key the predicate holds for, in order. `ctx.stop()` as in `filterArrayAsync`.
- [**filterObject**](./src/filterObject.ts): Keeps the own string-keyed properties whose value the predicate holds for. A type guard narrows each value by its own type.
- [**filterObjectAsync**](./src/filterObjectAsync.ts): Keeps the own string-keyed properties whose value the predicate holds for. `ctx.stop()` as in `filterArrayAsync`.
- [**filterObjectKeys**](./src/filterObjectKeys.ts): Keeps the own string-keyed properties whose key the predicate holds for. A type guard gives `Pick<T, K2>`, which holds when the guard is true for every key of `K2`, as an inferred guard is.
- [**filterObjectKeysAsync**](./src/filterObjectKeysAsync.ts): Keeps the own string-keyed properties whose key the predicate holds for. `ctx.stop()` as in `filterArrayAsync`.
- [**filterSet**](./src/filterSet.ts): Keeps the values the predicate holds for. A type guard narrows them.
- [**filterSetAsync**](./src/filterSetAsync.ts): Keeps the values the predicate holds for, in order. `ctx.stop()` as in `filterArrayAsync`.
- [**findArrayAsync**](./src/findArrayAsync.ts): The first value the predicate holds for, or `undefined`. Predicates start in index order and none starts once the answer is known; with no `concurrency` all start at once.
- [**findAsyncIterable**](./src/findAsyncIterable.ts): The first value the predicate holds for, or `undefined`, one at a time; reads no further once it is found. A type guard narrows it.
- [**findEntries**](./src/findEntries.ts): The first value the predicate holds for, or `undefined`. A type guard narrows it.
- [**findEntriesAsync**](./src/findEntriesAsync.ts): The first value the predicate holds for, or `undefined`. Concurrency as in `findArrayAsync`.
- [**findIndexArrayAsync**](./src/findIndexArrayAsync.ts): As `Array.prototype.findIndex`, async: the least index the predicate holds for, or `-1`. `concurrency` caps how many predicates run at once; they start in index order, and none starts once its index cannot be the answer or one has rejected. With no `concurrency` all start at once.
- [**findIterable**](./src/findIterable.ts): The first value the predicate holds for, or `undefined`. A type guard narrows it.
- [**findIterableAsync**](./src/findIterableAsync.ts): The first value the predicate holds for, or `undefined`. Reads the whole input first; concurrency as in `findArrayAsync`.
- [**findLastArrayAsync**](./src/findLastArrayAsync.ts): The last value the predicate holds for, or `undefined`. Predicates start from the last index down and none starts once the answer is known; with no `concurrency` all start at once.
- [**findLastEntries**](./src/findLastEntries.ts): The last value the predicate holds for, or `undefined`. A type guard narrows it.
- [**findLastEntriesAsync**](./src/findLastEntriesAsync.ts): The last value the predicate holds for, or `undefined`. Concurrency as in `findLastArrayAsync`.
- [**findLastMap**](./src/findLastMap.ts): The last value the predicate holds for, or `undefined`. A type guard narrows it.
- [**findLastMapAsync**](./src/findLastMapAsync.ts): The last value the predicate holds for, or `undefined`. Concurrency as in `findLastArrayAsync`.
- [**findLastObject**](./src/findLastObject.ts): The last own string-keyed value the predicate holds for, or `undefined`. A type guard narrows it.
- [**findLastObjectAsync**](./src/findLastObjectAsync.ts): The last own string-keyed value the predicate holds for, or `undefined`. Concurrency as in `findLastArrayAsync`.
- [**findLastSet**](./src/findLastSet.ts): The last value the predicate holds for, or `undefined`. A type guard narrows it.
- [**findLastSetAsync**](./src/findLastSetAsync.ts): The last value the predicate holds for, or `undefined`. Concurrency as in `findLastArrayAsync`.
- [**findMap**](./src/findMap.ts): The first value the predicate holds for, or `undefined`. A type guard narrows it.
- [**findMapAsync**](./src/findMapAsync.ts): The first value the predicate holds for, or `undefined`. Concurrency as in `findArrayAsync`.
- [**findObject**](./src/findObject.ts): The first own string-keyed value the predicate holds for, or `undefined`. A type guard narrows it.
- [**findObjectAsync**](./src/findObjectAsync.ts): The first own string-keyed value the predicate holds for, or `undefined`. Concurrency as in `findArrayAsync`.
- [**findSet**](./src/findSet.ts): The first value the predicate holds for, or `undefined`. A type guard narrows it.
- [**findSetAsync**](./src/findSetAsync.ts): The first value the predicate holds for, or `undefined`. Concurrency as in `findArrayAsync`.
- [**flatMapArrayAsync**](./src/flatMapArrayAsync.ts): Maps each value to several, any iterable, and gives them one after another in the input's order.
- [**flatMapAsyncIterable**](./src/flatMapAsyncIterable.ts): Maps each value to several and gives them one after another, lazily, one at a time as they are asked for.
- [**flatMapEntries**](./src/flatMapEntries.ts): Maps each pair to several pairs and gives them one after another.
- [**flatMapEntriesAsync**](./src/flatMapEntriesAsync.ts): Maps each pair to several pairs and gives them one after another in the input's order.
- [**flatMapIterable**](./src/flatMapIterable.ts): Maps each value to several and gives them one after another, lazily.
- [**flatMapIterableAsync**](./src/flatMapIterableAsync.ts): Maps each value to several and gives them one after another, lazily, one at a time as they are asked for.
- [**flatMapMap**](./src/flatMapMap.ts): Maps each entry to several entries. A later key is over an earlier one.
- [**flatMapMapAsync**](./src/flatMapMapAsync.ts): Maps each entry to several entries, in the input's order. A later key is over an earlier one.
- [**flatMapSet**](./src/flatMapSet.ts): Maps each value to several. Values that are the same become one.
- [**flatMapSetAsync**](./src/flatMapSetAsync.ts): Maps each value to several, in the input's order. Values that are the same become one.
- [**forEachArrayAsync**](./src/forEachArrayAsync.ts): Runs the callback for each value. After `ctx.stop()` no callback starts; with no `concurrency` all have started at once, so it holds only when called before the callback's first `await`.
- [**forEachAsyncIterable**](./src/forEachAsyncIterable.ts): Runs the callback for each value, awaiting each before the next is read. After `ctx.stop()` no callback starts and the input is read no further.
- [**forEachEntries**](./src/forEachEntries.ts): Runs the callback for each pair.
- [**forEachEntriesAsync**](./src/forEachEntriesAsync.ts): Runs the callback for each pair. `ctx.stop()` as in `forEachArrayAsync`.
- [**forEachIterable**](./src/forEachIterable.ts): Runs the callback for each value.
- [**forEachIterableAsync**](./src/forEachIterableAsync.ts): Runs the callback for each value. `ctx.stop()` as in `forEachArrayAsync`.
- [**forEachMapAsync**](./src/forEachMapAsync.ts): Runs the callback for each entry. `ctx.stop()` as in `forEachArrayAsync`.
- [**forEachObject**](./src/forEachObject.ts): Runs the callback for each own string-keyed property.
- [**forEachObjectAsync**](./src/forEachObjectAsync.ts): Runs the callback for each own string-keyed property. `ctx.stop()` as in `forEachArrayAsync`.
- [**forEachSetAsync**](./src/forEachSetAsync.ts): Runs the callback for each value. `ctx.stop()` as in `forEachArrayAsync`.
- [**indexOfAsyncIterable**](./src/indexOfAsyncIterable.ts): The index of the first value that is `===` the value, or `-1`, as `Array.prototype.indexOf`. Reads no further once it is found.
- [**indexOfIterable**](./src/indexOfIterable.ts): The index of the first value that is `===` the value, or `-1`, as `Array.prototype.indexOf`. Reads no further once it is found.
- [**keyOfEntries**](./src/keyOfEntries.ts): The key of the first pair whose value is `===` the value, as `Array.prototype.indexOf` compares: `NaN` is never found. `undefined` when none is.
- [**keyOfMap**](./src/keyOfMap.ts): The first key whose value is `===` the value, or `undefined`. As `keyOfEntries`.
- [**keyOfObject**](./src/keyOfObject.ts): The first own string key whose value is `===` the value, or `undefined`. As `keyOfEntries`.
- [**lastKeyOfEntries**](./src/lastKeyOfEntries.ts): The key of the last pair whose value is `===` the value, or `undefined`. As `keyOfEntries`.
- [**lastKeyOfMap**](./src/lastKeyOfMap.ts): The last key whose value is `===` the value, or `undefined`. As `keyOfEntries`.
- [**lastKeyOfObject**](./src/lastKeyOfObject.ts): The last own string key whose value is `===` the value, or `undefined`. As `keyOfEntries`.
- [**mapArrayAsync**](./src/mapArrayAsync.ts): Maps each value; the results are in the input's order.
- [**mapAsyncIterable**](./src/mapAsyncIterable.ts): Maps each value, lazily, one at a time as they are asked for.
- [**mapEntries**](./src/mapEntries.ts): Maps the value of each pair and keeps its key.
- [**mapEntriesAsync**](./src/mapEntriesAsync.ts): Maps the value of each pair and keeps its key; the pairs are in the input's order.
- [**mapEntriesKeys**](./src/mapEntriesKeys.ts): Maps the key of each pair and keeps its value.
- [**mapEntriesKeysAsync**](./src/mapEntriesKeysAsync.ts): Maps the key of each pair and keeps its value; the pairs are in the input's order.
- [**mapIterable**](./src/mapIterable.ts): Maps each value, lazily.
- [**mapIterableAsync**](./src/mapIterableAsync.ts): Maps each value, lazily, one at a time as they are asked for.
- [**mapMap**](./src/mapMap.ts): Maps the value of each entry and keeps its key.
- [**mapMapAsync**](./src/mapMapAsync.ts): Maps the value of each entry and keeps its key, in the input's order.
- [**mapMapKeys**](./src/mapMapKeys.ts): Maps the key of each entry and keeps its value. A later entry is over an earlier one of the same new key.
- [**mapMapKeysAsync**](./src/mapMapKeysAsync.ts): Maps the key of each entry and keeps its value, in the input's order. A later entry is over an earlier one of the same new key.
- [**mapObject**](./src/mapObject.ts): Maps the value of each own string-keyed property and keeps its key.
- [**mapObjectAsync**](./src/mapObjectAsync.ts): Maps the value of each own string-keyed property and keeps its key, in the input's order.
- [**mapObjectKeys**](./src/mapObjectKeys.ts): Maps the key of each own string-keyed property and keeps its value. A later property is over an earlier one of the same new key.
- [**mapObjectKeysAsync**](./src/mapObjectKeysAsync.ts): Maps the key of each own string-keyed property and keeps its value, in the input's order. A later property is over an earlier one of the same new key.
- [**mapSet**](./src/mapSet.ts): Maps each value. Values that map to the same one become one.
- [**mapSetAsync**](./src/mapSetAsync.ts): Maps each value, in the input's order. Values that map to the same one become one.
- [**reduceArrayAsync**](./src/reduceArrayAsync.ts): As `Array.prototype.reduce`, each reducer awaited before the next starts: with no first value, from the first value on, and an empty input then rejects with a `TypeError`. After `ctx.stop()` no reducer starts, and the result is what the last one gave.
- [**reduceAsyncIterable**](./src/reduceAsyncIterable.ts): As `reduceArrayAsync`. After `ctx.stop()` the input is read no further.
- [**reduceEntries**](./src/reduceEntries.ts): Reduces the values of the pairs, as `Array.prototype.reduce`: with no first value from the first on; an empty input then throws a `TypeError`. A first value of `undefined` is a first value.
- [**reduceEntriesAsync**](./src/reduceEntriesAsync.ts): As `reduceArrayAsync`, of the values of the pairs.
- [**reduceIterable**](./src/reduceIterable.ts): Reduces, as `Array.prototype.reduce`: with no first value from the first on; an empty input then throws a `TypeError`. A first value of `undefined` is a first value.
- [**reduceIterableAsync**](./src/reduceIterableAsync.ts): As `reduceArrayAsync`, of the values.
- [**reduceMap**](./src/reduceMap.ts): Reduces the values, as `Array.prototype.reduce`: with no first value from the first on; an empty input then throws a `TypeError`. A first value of `undefined` is a first value.
- [**reduceMapAsync**](./src/reduceMapAsync.ts): As `reduceArrayAsync`, of the values.
- [**reduceObject**](./src/reduceObject.ts): Reduces the own string-keyed values, as `Array.prototype.reduce`: with no first value from the first on; an empty input then throws a `TypeError`. A first value of `undefined` is a first value.
- [**reduceObjectAsync**](./src/reduceObjectAsync.ts): As `reduceArrayAsync`, of the own string-keyed values.
- [**reduceRightArrayAsync**](./src/reduceRightArrayAsync.ts): As `reduceArrayAsync`, from the last value to the first.
- [**reduceRightEntries**](./src/reduceRightEntries.ts): Reduces the values of the pairs, as `Array.prototype.reduceRight`: from the last to the first, and with no first value from the last on; an empty input then throws a `TypeError`.
- [**reduceRightEntriesAsync**](./src/reduceRightEntriesAsync.ts): As `reduceArrayAsync`, of the values of the pairs, from the last to the first.
- [**reduceRightMap**](./src/reduceRightMap.ts): Reduces the values, as `Array.prototype.reduceRight`: from the last to the first, and with no first value from the last on; an empty input then throws a `TypeError`.
- [**reduceRightMapAsync**](./src/reduceRightMapAsync.ts): As `reduceArrayAsync`, of the values, from the last to the first.
- [**reduceRightObject**](./src/reduceRightObject.ts): Reduces the own string-keyed values, as `Array.prototype.reduceRight`: from the last to the first, and with no first value from the last on; an empty input then throws a `TypeError`.
- [**reduceRightObjectAsync**](./src/reduceRightObjectAsync.ts): As `reduceArrayAsync`, of the own string-keyed values, from the last to the first.
- [**reduceRightSet**](./src/reduceRightSet.ts): Reduces the values, as `Array.prototype.reduceRight`: from the last to the first, and with no first value from the last on; an empty input then throws a `TypeError`.
- [**reduceRightSetAsync**](./src/reduceRightSetAsync.ts): As `reduceArrayAsync`, of the values, from the last to the first.
- [**reduceSet**](./src/reduceSet.ts): Reduces the values, as `Array.prototype.reduce`: with no first value from the first on; an empty input then throws a `TypeError`. A first value of `undefined` is a first value.
- [**reduceSetAsync**](./src/reduceSetAsync.ts): As `reduceArrayAsync`, of the values.
- [**reverseAsyncIterable**](./src/reverseAsyncIterable.ts): Reads all of it, and gives the values in an array in the opposite order.
- [**reverseIterable**](./src/reverseIterable.ts): Reads all of it, and gives the values in an array in the opposite order.
- [**reverseMap**](./src/reverseMap.ts): The entries in the opposite order.
- [**reverseObject**](./src/reverseObject.ts): The own string-keyed properties in the opposite order. Keys that look like whole numbers still come first, in rising order: the language orders them so.
- [**reverseSet**](./src/reverseSet.ts): The values in the opposite order.
- [**someArrayAsync**](./src/someArrayAsync.ts): Whether the predicate holds for any value; `false` for none at all. Predicates start in index order and none starts once one gives `true`; with no `concurrency` all start at once.
- [**someAsyncIterable**](./src/someAsyncIterable.ts): Whether the predicate holds for any value, one at a time; reads no further once one gives `true`.
- [**someEntries**](./src/someEntries.ts): Whether the predicate holds for any value; `false` for none at all.
- [**someEntriesAsync**](./src/someEntriesAsync.ts): Whether the predicate holds for any value. Concurrency as in `someArrayAsync`.
- [**someIterable**](./src/someIterable.ts): Whether the predicate holds for any value; `false` for none at all.
- [**someIterableAsync**](./src/someIterableAsync.ts): Whether the predicate holds for any value. Reads the whole input first; concurrency as in `someArrayAsync`.
- [**someMap**](./src/someMap.ts): Whether the predicate holds for any value; `false` for none at all.
- [**someMapAsync**](./src/someMapAsync.ts): Whether the predicate holds for any value. Concurrency as in `someArrayAsync`.
- [**someObject**](./src/someObject.ts): Whether the predicate holds for any own string-keyed property; `false` for none at all.
- [**someObjectAsync**](./src/someObjectAsync.ts): Whether the predicate holds for any own string-keyed property. Concurrency as in `someArrayAsync`.
- [**someSet**](./src/someSet.ts): Whether the predicate holds for any value; `false` for none at all.
- [**someSetAsync**](./src/someSetAsync.ts): Whether the predicate holds for any value. Concurrency as in `someArrayAsync`.
- [**sortArrayBy**](./src/sortArrayBy.ts): The values in a new array, ordered by what the selector gives, called once for each. Equal ranks keep their order; a `NaN` rank, an invalid Date too, comes last.
- [**sortArrayByAsync**](./src/sortArrayByAsync.ts): The values in a new array, ordered by what the selector gives, awaited once for each. Equal ranks keep their order; a `NaN` rank, an invalid Date too, comes last.
- [**sortAsyncIterable**](./src/sortAsyncIterable.ts): Reads all of it, and gives the values ordered by the comparator, or as `toSorted` orders with none.
- [**sortAsyncIterableBy**](./src/sortAsyncIterableBy.ts): Reads all of it, and gives the values ordered by what the selector gives, awaited once for each, all at once. As `sortArrayByAsync`.
- [**sortEntries**](./src/sortEntries.ts): The pairs ordered by their values, by the comparator, or as `toSorted` orders with none.
- [**sortEntriesBy**](./src/sortEntriesBy.ts): The pairs ordered by what the selector gives, called once for each. As `sortArrayBy`.
- [**sortEntriesByAsync**](./src/sortEntriesByAsync.ts): The pairs ordered by what the selector gives, awaited once for each. As `sortArrayByAsync`.
- [**sortEntriesByKey**](./src/sortEntriesByKey.ts): The pairs ordered by their keys, by the comparator, or as `toSorted` orders with none.
- [**sortIterable**](./src/sortIterable.ts): The values in a new array, ordered by the comparator, or as `toSorted` orders with none.
- [**sortIterableBy**](./src/sortIterableBy.ts): The values in an array, ordered by what the selector gives, called once for each. As `sortArrayBy`.
- [**sortIterableByAsync**](./src/sortIterableByAsync.ts): The values in an array, ordered by what the selector gives, awaited once for each. As `sortArrayByAsync`.
- [**sortMap**](./src/sortMap.ts): The entries ordered by their values, by the comparator, or as `toSorted` orders with none.
- [**sortMapBy**](./src/sortMapBy.ts): The entries ordered by what the selector gives, called once for each. As `sortArrayBy`.
- [**sortMapByAsync**](./src/sortMapByAsync.ts): The entries ordered by what the selector gives, awaited once for each. As `sortArrayByAsync`.
- [**sortMapByKey**](./src/sortMapByKey.ts): The entries ordered by their keys, by the comparator, or as `toSorted` orders with none.
- [**sortObject**](./src/sortObject.ts): The own string-keyed properties ordered by their values, by the comparator, or as `toSorted` orders with none. Keys that look like whole numbers still come first, in rising order: the language orders them so.
- [**sortObjectBy**](./src/sortObjectBy.ts): The own string-keyed properties ordered by what the selector gives, called once for each. As `sortArrayBy`. Keys that look like whole numbers still come first, in rising order: the language orders them so.
- [**sortObjectByAsync**](./src/sortObjectByAsync.ts): The own string-keyed properties ordered by what the selector gives, awaited once for each. As `sortArrayByAsync`. Keys that look like whole numbers still come first, in rising order: the language orders them so.
- [**sortObjectByKey**](./src/sortObjectByKey.ts): The own string-keyed properties ordered by their keys, by the comparator, or as `toSorted` orders with none. Keys that look like whole numbers still come first, in rising order: the language orders them so.
- [**sortSet**](./src/sortSet.ts): The values ordered by the comparator, or as `toSorted` orders with none.
- [**sortSetBy**](./src/sortSetBy.ts): The values ordered by what the selector gives, called once for each. As `sortArrayBy`.
- [**sortSetByAsync**](./src/sortSetByAsync.ts): The values ordered by what the selector gives, awaited once for each. As `sortArrayByAsync`.
- [**toObjectIterable**](./src/toObjectIterable.ts): An object of the pairs, a later key over an earlier one. Each key is an own key: a `__proto__` key never sets the prototype.

<!-- EXPORTS_END -->

## Installation

```bash
npm install @bemoje/iter
```

## Usage

A name is `<helper><support>[variant][Async]`: `filterMap`, `mapObjectKeys`, `sortSetBy`, `findEntriesAsync`. The supports are Array (`Async` forms only: the native prototype has the rest), Entries (any iterable of pairs), Object, Map, Set, Iterable and AsyncIterable. A callback gets what the native method of its container gives: `(value, key, map)` for a Map. Each function gives a new container and leaves its input unchanged; `filter`, `map`, `flatMap` and `concat` of an Iterable or AsyncIterable are lazy.

```ts
import { filterMap } from '@bemoje/iter/filterMap'
import { forEachArrayAsync } from '@bemoje/iter/forEachArrayAsync'
import { mapArrayAsync } from '@bemoje/iter/mapArrayAsync'
import { mapObject } from '@bemoje/iter/mapObject'
import { sortMapBy } from '@bemoje/iter/sortMapBy'

const ages = new Map([
  ['ann', 31],
  ['bo', 7],
])
filterMap(ages, (age) => age >= 18) // Map { 'ann' => 31 }
sortMapBy(ages, (age) => age) // Map { 'bo' => 7, 'ann' => 31 }
mapObject({ a: 1, b: 2 }, (value) => value * 10) // { a: 10, b: 20 }

// An async callback may give a promise; concurrency caps how many run at once
await mapArrayAsync(urls, fetchText, { concurrency: 4 })

// ctx.stop() starts no further callback
await forEachArrayAsync(
  jobs,
  async (job, index, jobs, ctx) => {
    if ((await job.run()) === 'fatal') ctx.stop()
  },
  { concurrency: 1 }
)
```
