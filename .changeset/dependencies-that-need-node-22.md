---
'@mono/cli': minor
'@mono/date': minor
'@mono/decorators': minor
'@mono/monorepo': minor
---

The dependencies are upgraded to their latest versions, some of them by a major version, and that raises what the package needs:

- `@bemoje/cli`, `@bemoje/date` and `@bemoje/decorators` use `enhanced-ms` 5, which is an ES module only. Loaded with `import` nothing changes. Loaded with `require()`, the package now needs Node 22.12 or newer, the first version in which `require()` loads an ES module.
- `@bemoje/monorepo` uses `typescript` 6 (it was 5), `glob` 15 and `upath` 3.

No change in the API. A duration that cannot be parsed, given to `lazyProp`, `memoizeSync` or `memoizeAsync`, counts as 0 as before.
