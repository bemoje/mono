---
'@bemoje/iter': minor
---

New `findKey`, `findLastKey`, `findKeyAsync` and `findLastKeyAsync` give the first or last key of a Map or a plain object whose value a predicate holds for, or `undefined`. New `findLastIndexAsync` gives the greatest index of an array an awaited predicate holds for, or `-1`. New `findIndices` and `findIndicesAsync` give every such index of an array, ascending; `findIndices.iterable` and `findIndices.asyncIterable` give them lazily for any iterable.
