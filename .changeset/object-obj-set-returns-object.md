---
'@bemoje/object': major
---

`defineMethod`, `defineGetter`, `defineSetter` and `defineLazyProperty` take only the attributes (`configurable`, `enumerable`, and `writable` for a method) as their last argument: it can no longer replace the function. The function is typed with the object as `this`, also in `defineAccessors`.
