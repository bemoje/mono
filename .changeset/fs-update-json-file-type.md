---
'@bemoje/fs': patch
---

The callback of `updateJsonFile` and `updateJsonFileSync` gets a `Record<string, unknown>` in place of a bare `object` when nothing says what the file holds, so `pkg.version = '2.0.0'` compiles.
