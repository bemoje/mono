---
'@bemoje/iter': major
---

A new lib: the classic helpers for each container, strongly typed, a callback getting what the native method of its container gives.

- filter and map: `filter<Support>` and `map<Support>`, and `filter<Support>Keys` and `map<Support>Keys` for Entries, Object and Map, with `Async` forms (`concurrency`, and `ctx.stop()` for a filter). Supports: Array (async only), Entries, Object, Map, Set, Iterable (lazy) and AsyncIterable (lazy). `filterMap`, `filterSet`, `filterIterable`, `mapMap`, `mapSet`, `mapIterable` and `mapObject` change shape. `filterArray` and `mapArray` are gone (use the native methods), and so are `filterIterableEntries` and `filterIterableKeys` (use `filterEntries`, `filterEntriesKeys`).
