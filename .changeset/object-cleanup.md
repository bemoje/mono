---
'@bemoje/object': major
---

New `getOrInsertComputed(collection, key, create)`: the value of a key of a Map, a WeakMap or an object, made and stored first when the key is not there. Its type takes `getOrInsertComputed(new Map<string, string[]>(), 'a', () => [])`.

- `objGetOrDefault` is gone: use `getOrInsertComputed`. That one looks only at own keys, so `'constructor'` is no longer found on an empty object.
- `mapGetOrDefault` of the map package, which is gone, is `getOrInsertComputed` too. `create` gets only the key, and the collection has to be a real Map or WeakMap.
