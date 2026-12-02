---
'@bemoje/map': patch
'@bemoje/decorators': patch
---

`TimeoutWeakMap` uses only the timers that every platform has, so `@bemoje/map` and `@bemoje/decorators` (whose `lazyProp` with a `maxAge` uses it) also load in a browser. In node its timers still do not keep the process alive.

- An entry that replaces another gets its whole time. The timer of the replaced entry was left running, and removed the new entry when the time of the old one was over.
- Reading an entry gives it its whole time again by stopping its timer and starting a new one, with the timeout the entry was set with. It used a method that only node's timers have.
- For a class that extends it: the entries in `wmap` also hold the timeout of the entry, and the two new protected methods `refresh` and `startTimer` do the timer work.
