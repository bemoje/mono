---
'@bemoje/fn': patch
'@bemoje/regex': patch
'@bemoje/tscode': patch
---

Three libs import less of node, and two of them now nothing: `@bemoje/fn` and `@bemoje/regex` also load in a browser.

- `@bemoje/fn`: `functionSpy` no longer imports node's `util/types` to see whether a function is async. It now gives back the generator of an async generator function: it handed back a promise of it, which cannot be iterated.
- `@bemoje/regex`: the matches of `rexecIterator` are shown by `console.log` as before, without importing node's `util`.
- `@bemoje/tscode`: `parseImportStatement` no longer depends on `upath`. A module path that starts with a drive letter (`C:/dir/module`) is `absolute` on every platform; outside Windows it was a `package`.
