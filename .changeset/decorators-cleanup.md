---
'@bemoje/decorators': major
---

`lazyProp(maxAge)` keeps to its `maxAge`:

- A value is renewed once it is of that age, also when it is read often. Each read used to start the time anew.
- It holds for a method too, where it was ignored.
- Two members with the same decorator (`const lazy = lazyProp(1000)`) no longer share a value.
- A `maxAge` it cannot honour throws a RangeError: a text that is no time, less than 1 ms, or more than 2147483647 ms (24.8 days). `'30 days'` used to expire at once, and a text that is no time after 0 ms.
