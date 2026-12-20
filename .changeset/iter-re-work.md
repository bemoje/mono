---
'@bemoje/iter': major
---

A new lib: the classic helpers for each container, strongly typed, a callback getting what the native method of its container gives.

- filter and map: `filter<Support>` and `map<Support>`, and `filter<Support>Keys` and `map<Support>Keys` for Entries, Object and Map, with `Async` forms (`concurrency`, and `ctx.stop()` for a filter). Supports: Array (async only), Entries, Object, Map, Set, Iterable (lazy) and AsyncIterable (lazy). `filterMap`, `filterSet`, `filterIterable`, `mapMap`, `mapSet`, `mapIterable` and `mapObject` change shape. `filterArray` and `mapArray` are gone (use the native methods), and so are `filterIterableEntries` and `filterIterableKeys` (use `filterEntries`, `filterEntriesKeys`).
- sort, reverse and concat: `sort<Support>` by a comparator or none, as `toSorted` (Entries, Object, Map, Set, Iterable, AsyncIterable), `sort<Support>ByKey` for Entries, Object and Map; `sort<Support>By` by a selector giving a number, string, bigint or Date, once for each element, a stable order, with `Async` forms (`concurrency`); `reverse<Support>` for Object, Map, Set, Iterable and AsyncIterable; `concat<Support>` for Object, Map, Iterable (lazy) and AsyncIterable (lazy, sync inputs too). Each gives a new container.
