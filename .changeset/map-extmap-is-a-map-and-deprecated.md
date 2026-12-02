---
'@bemoje/map': major
---

`ExtMap` is deprecated: use a plain `Map` with the functions of this lib, of `@bemoje/iter` and of `@bemoje/object`, which do the same and take any Map. It will be removed in a later major version.

Until then it is a real `Map`: it extends `Map`, where it kept a Map behind it and passed every call on.

- `extMap instanceof Map` is true, and whatever takes a Map takes it (`new Map(extMap)`, `structuredClone`).
- Its `target` property is gone: the entries are in the map itself. `toMap()` gives a plain Map of them, as before.
- `ExtMap.map` gives a map of the key and the value that the mapper returns for each entry, as its type says. It kept the old key and stored the returned pair as the value.
- `countUniques` returns a plain `Map`, not an `ExtMap`: use `sortByValues`, `entriesArray` and the other functions on it.
- The lib no longer depends on `@bemoje/composition`, and `ExtMap` no longer imports node's `util` to be shown by `console.log`.
