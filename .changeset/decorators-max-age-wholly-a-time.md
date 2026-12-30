---
'@bemoje/decorators': patch
---

`lazyProp`, `memoizeSync` and `memoizeAsync` throw a RangeError for a `maxAge` text that is only in part a time, such as `'5 min foo'`, `'5 meters'` (read as 5 minutes) or `'.5 s'` (read as 5 seconds).
