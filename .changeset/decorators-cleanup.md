---
'@bemoje/decorators': major
---

`lazyProp(maxAge)` keeps to its `maxAge`:

- A value is renewed once it is of that age, also when it is read often. Each read used to start the time anew.
- It holds for a method too, where it was ignored.
- Two members with the same decorator (`const lazy = lazyProp(1000)`) no longer share a value.

`lazyProp`, `memoizeSync` and `memoizeAsync` throw a RangeError for a `maxAge` they cannot honour, right where the decorator is made: a text that is no time or starts with a minus sign, `NaN`, less than 1 ms, or more than 2147483647 ms (24.8 days). `lazyProp('30 days')` used to expire at once, and `memoizeSync('nonsense')` and `memoizeSync(0)` to keep a value forever: leave the `maxAge` out for that.

`TimeoutWeakMap` of the map package, which `lazyProp` used, is gone with that package and has no replacement.
