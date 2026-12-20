# @bemoje/iter

Typed filter, map, reduce, sort, find, flatMap and more for arrays, entries, objects, Maps, Sets and iterables, sync and async.

[![TypeScript](https://img.shields.io/badge/TypeScript-5-blue)](https://www.typescriptlang.org/) [![Module](https://img.shields.io/badge/Module-ESM-yellow)](https://nodejs.org/api/esm.html)

## Exports

<!-- EXPORTS_START generated, overwritten -->

- [**concatAsyncIterables**](./src/concatAsyncIterables.ts): The values of each, sync or async, one after another, lazily, one at a time as they are asked for.
- [**concatIterables**](./src/concatIterables.ts): The values of each, one after another, lazily.
- [**concatMaps**](./src/concatMaps.ts): The entries of each, one after another. A later key is over an earlier one, and keeps the earlier one's place.
- [**concatObjects**](./src/concatObjects.ts): The own string-keyed properties of each, one after another, in a new object. A later key is over an earlier one, and keeps the earlier one's place. Keys that look like whole numbers still come first, in rising order: the language orders them so. Typed `A & B`, as `Object.assign`: a key both have with different types is `never`.
- [**everyInArrayAsync**](./src/everyInArrayAsync.ts): Whether the predicate holds for every value; `true` for none at all. Predicates start in index order and none starts once one gives `false`; with no `concurrency` all start at once.
- [**everyInAsyncIterable**](./src/everyInAsyncIterable.ts): Whether the predicate holds for every value, one at a time; reads no further once one gives `false`.
- [**everyInEntries**](./src/everyInEntries.ts): Whether the predicate holds for every value; `true` for none at all.
- [**everyInEntriesAsync**](./src/everyInEntriesAsync.ts): Whether the predicate holds for every value. Concurrency as in `everyInArrayAsync`.
- [**everyInIterable**](./src/everyInIterable.ts): Whether the predicate holds for every value; `true` for none at all.
- [**everyInIterableAsync**](./src/everyInIterableAsync.ts): Whether the predicate holds for every value. Reads the whole input first; concurrency as in `everyInArrayAsync`.
- [**everyInMap**](./src/everyInMap.ts): Whether the predicate holds for every value; `true` for none at all.
- [**everyInMapAsync**](./src/everyInMapAsync.ts): Whether the predicate holds for every value. Concurrency as in `everyInArrayAsync`.
- [**everyInObject**](./src/everyInObject.ts): Whether the predicate holds for every own string-keyed property; `true` for none at all.
- [**everyInObjectAsync**](./src/everyInObjectAsync.ts): Whether the predicate holds for every own string-keyed property. Concurrency as in `everyInArrayAsync`.
- [**everyInSet**](./src/everyInSet.ts): Whether the predicate holds for every value; `true` for none at all.
- [**everyInSetAsync**](./src/everyInSetAsync.ts): Whether the predicate holds for every value. Concurrency as in `everyInArrayAsync`.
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
- [**findInArrayAsync**](./src/findInArrayAsync.ts): The first value the predicate holds for, or `undefined`. Predicates start in index order and none starts once the answer is known; with no `concurrency` all start at once.
- [**findInAsyncIterable**](./src/findInAsyncIterable.ts): The first value the predicate holds for, or `undefined`, one at a time; reads no further once it is found. A type guard narrows it.
- [**findInEntries**](./src/findInEntries.ts): The first value the predicate holds for, or `undefined`. A type guard narrows it.
- [**findInEntriesAsync**](./src/findInEntriesAsync.ts): The first value the predicate holds for, or `undefined`. Concurrency as in `findInArrayAsync`.
- [**findInIterable**](./src/findInIterable.ts): The first value the predicate holds for, or `undefined`. A type guard narrows it.
- [**findInIterableAsync**](./src/findInIterableAsync.ts): The first value the predicate holds for, or `undefined`. Reads the whole input first; concurrency as in `findInArrayAsync`.
- [**findInMap**](./src/findInMap.ts): The first value the predicate holds for, or `undefined`. A type guard narrows it.
- [**findInMapAsync**](./src/findInMapAsync.ts): The first value the predicate holds for, or `undefined`. Concurrency as in `findInArrayAsync`.
- [**findInObject**](./src/findInObject.ts): The first own string-keyed value the predicate holds for, or `undefined`. A type guard narrows it.
- [**findInObjectAsync**](./src/findInObjectAsync.ts): The first own string-keyed value the predicate holds for, or `undefined`. Concurrency as in `findInArrayAsync`.
- [**findInSet**](./src/findInSet.ts): The first value the predicate holds for, or `undefined`. A type guard narrows it.
- [**findInSetAsync**](./src/findInSetAsync.ts): The first value the predicate holds for, or `undefined`. Concurrency as in `findInArrayAsync`.
- [**findIndexInArrayAsync**](./src/findIndexInArrayAsync.ts): As `Array.prototype.findIndex`, async: the least index the predicate holds for, or `-1`. `concurrency` caps how many predicates run at once; they start in index order, and none starts once its index cannot be the answer or one has rejected. With no `concurrency` all start at once.
- [**findLastInArrayAsync**](./src/findLastInArrayAsync.ts): The last value the predicate holds for, or `undefined`. Predicates start from the last index down and none starts once the answer is known; with no `concurrency` all start at once.
- [**findLastInEntries**](./src/findLastInEntries.ts): The last value the predicate holds for, or `undefined`. A type guard narrows it.
- [**findLastInEntriesAsync**](./src/findLastInEntriesAsync.ts): The last value the predicate holds for, or `undefined`. Concurrency as in `findLastInArrayAsync`.
- [**findLastInMap**](./src/findLastInMap.ts): The last value the predicate holds for, or `undefined`. A type guard narrows it.
- [**findLastInMapAsync**](./src/findLastInMapAsync.ts): The last value the predicate holds for, or `undefined`. Concurrency as in `findLastInArrayAsync`.
- [**findLastInObject**](./src/findLastInObject.ts): The last own string-keyed value the predicate holds for, or `undefined`. A type guard narrows it.
- [**findLastInObjectAsync**](./src/findLastInObjectAsync.ts): The last own string-keyed value the predicate holds for, or `undefined`. Concurrency as in `findLastInArrayAsync`.
- [**findLastInSet**](./src/findLastInSet.ts): The last value the predicate holds for, or `undefined`. A type guard narrows it.
- [**findLastInSetAsync**](./src/findLastInSetAsync.ts): The last value the predicate holds for, or `undefined`. Concurrency as in `findLastInArrayAsync`.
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
- [**forEachInArrayAsync**](./src/forEachInArrayAsync.ts): Runs the callback for each value. After `ctx.stop()` no callback starts; with no `concurrency` all have started at once, so it holds only when called before the callback's first `await`.
- [**forEachInAsyncIterable**](./src/forEachInAsyncIterable.ts): Runs the callback for each value, awaiting each before the next is read. After `ctx.stop()` no callback starts and the input is read no further.
- [**forEachInEntries**](./src/forEachInEntries.ts): Runs the callback for each pair.
- [**forEachInEntriesAsync**](./src/forEachInEntriesAsync.ts): Runs the callback for each pair. `ctx.stop()` as in `forEachInArrayAsync`.
- [**forEachInIterable**](./src/forEachInIterable.ts): Runs the callback for each value.
- [**forEachInIterableAsync**](./src/forEachInIterableAsync.ts): Runs the callback for each value. `ctx.stop()` as in `forEachInArrayAsync`.
- [**forEachInMapAsync**](./src/forEachInMapAsync.ts): Runs the callback for each entry. `ctx.stop()` as in `forEachInArrayAsync`.
- [**forEachInObject**](./src/forEachInObject.ts): Runs the callback for each own string-keyed property.
- [**forEachInObjectAsync**](./src/forEachInObjectAsync.ts): Runs the callback for each own string-keyed property. `ctx.stop()` as in `forEachInArrayAsync`.
- [**forEachInSetAsync**](./src/forEachInSetAsync.ts): Runs the callback for each value. `ctx.stop()` as in `forEachInArrayAsync`.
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
- [**objectFromEntries**](./src/objectFromEntries.ts): An object of the pairs, a later key over an earlier one. Each key is an own key: a `__proto__` key never sets the prototype.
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
- [**someInArrayAsync**](./src/someInArrayAsync.ts): Whether the predicate holds for any value; `false` for none at all. Predicates start in index order and none starts once one gives `true`; with no `concurrency` all start at once.
- [**someInAsyncIterable**](./src/someInAsyncIterable.ts): Whether the predicate holds for any value, one at a time; reads no further once one gives `true`.
- [**someInEntries**](./src/someInEntries.ts): Whether the predicate holds for any value; `false` for none at all.
- [**someInEntriesAsync**](./src/someInEntriesAsync.ts): Whether the predicate holds for any value. Concurrency as in `someInArrayAsync`.
- [**someInIterable**](./src/someInIterable.ts): Whether the predicate holds for any value; `false` for none at all.
- [**someInIterableAsync**](./src/someInIterableAsync.ts): Whether the predicate holds for any value. Reads the whole input first; concurrency as in `someInArrayAsync`.
- [**someInMap**](./src/someInMap.ts): Whether the predicate holds for any value; `false` for none at all.
- [**someInMapAsync**](./src/someInMapAsync.ts): Whether the predicate holds for any value. Concurrency as in `someInArrayAsync`.
- [**someInObject**](./src/someInObject.ts): Whether the predicate holds for any own string-keyed property; `false` for none at all.
- [**someInObjectAsync**](./src/someInObjectAsync.ts): Whether the predicate holds for any own string-keyed property. Concurrency as in `someInArrayAsync`.
- [**someInSet**](./src/someInSet.ts): Whether the predicate holds for any value; `false` for none at all.
- [**someInSetAsync**](./src/someInSetAsync.ts): Whether the predicate holds for any value. Concurrency as in `someInArrayAsync`.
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

<!-- EXPORTS_END -->

## Installation

```bash
npm install @bemoje/iter
```

## Usage

A name is `<helper>[In]<support>[variant][Async]`: `filterMap`, `mapObjectKeys`, `sortSetBy`, `findInEntriesAsync`, `concatMaps`. `every`, `some`, `find`, `findLast`, `findIndex` and `forEach` take `In`, since the container is where they look; `concat` names its supports in the plural. The supports are Array (`Async` forms only: the native prototype has the rest), Entries (any iterable of pairs), Object, Map, Set, Iterable and AsyncIterable. A callback gets what the native method of its container gives: `(value, key, map)` for a Map. Each function gives a new container and leaves its input unchanged; `filter`, `map`, `flatMap` and `concat` of an Iterable or AsyncIterable are lazy.

```ts
import { filterMap } from '@bemoje/iter/filterMap'
import { forEachInArrayAsync } from '@bemoje/iter/forEachInArrayAsync'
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
await forEachInArrayAsync(
  jobs,
  async (job, index, jobs, ctx) => {
    if ((await job.run()) === 'fatal') ctx.stop()
  },
  { concurrency: 1 }
)
```
