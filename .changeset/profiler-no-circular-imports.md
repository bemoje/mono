---
'@bemoje/profiler': patch
---

The internal modules no longer import each other in a circle: `Profiler.enabled` is kept in a small module that `Profiler` and the wrapped functions both read. Nothing changes for a user.
