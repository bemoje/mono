---
'@bemoje/iter': patch
---

When a helper refuses another iterable at run time, the message names only a form the helper has, the one for what was passed: `map.iterable` for an iterable, `map.asyncIterable` for an async iterable, `concat.iterables` and `concat.asyncIterables` for `concat`. A helper with no such form says what it takes and names none.
