---
'@bemoje/stacktrace': minor
---

The subpath `@bemoje/stacktrace/enable` calls `enablePrettyStackTrace()` when it is loaded, so a program gets pretty stack traces without changing its code: `node --import @bemoje/stacktrace/enable main.js`. It is a file of its own that takes the lib from the index, which `sideEffects` names, so a bundler keeps it.
