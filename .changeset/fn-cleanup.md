---
'@bemoje/fn': major
---

New `toError`: what was thrown, as an Error. It comes from `@bemoje/object`, on which this package no longer depends.

`bindArg` and `bindArgs`:

- They check the type of a bound value: `bindArg(f, 1, 'not a number')` compiled. An index that the function has no parameter for does not compile either, nor does one for `bindArg` whose type is a union, as `0 | 1`. An index that is no whole number from 0 throws a RangeError: `-1` put the value in the wrong place.
- The function they return has the right type: `bindArgs` kept a bound parameter of a literal type, and both dropped a `this` parameter. They hand on `this`, which was lost.
- A bound value keeps its index when fewer arguments are given than come before it, and `bindArgs` hands on optional and rest arguments, which it dropped.
- Their type parameters are now the function and the index, or the union of indices.

`functionSpy` returns a function typed by the one it wraps, its `this` too, no longer `any`. The function that `MethodWrapper`, `GetterWrapper` and `IgnorePredicate` are given returns `unknown`, no longer `any`.
