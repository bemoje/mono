---
'@bemoje/is': minor
---

`isObject` narrows to `Record<string, unknown>` instead of `object`, so the keys of a value it accepts can be read without a cast.

The examples of `isObjectType` call it by its name.
