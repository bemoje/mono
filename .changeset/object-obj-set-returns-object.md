---
'@bemoje/object': major
---

`objSet` returns the object, typed with the key it set, no longer the value, and takes any key. `defineValue`, `defineMethod`, `defineGetter`, `defineSetter` and `defineLazyProperty` take only the attributes (`configurable`, `enumerable`, and `writable` for a value) as their last argument: it can no longer replace the value or the accessor. The getter of `defineLazyProperty` is typed with the object as `this`.
