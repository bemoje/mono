---
'@bemoje/stacktrace': major
---

**Removed:** the subpath `@bemoje/stacktrace/main`, a module that exported nothing and called `enablePrettyStackTrace()` when it was imported. In the published package it pointed at the index, so importing it did nothing. Call it yourself: `import { enablePrettyStackTrace } from '@bemoje/stacktrace/enablePrettyStackTrace'`, then `enablePrettyStackTrace()`.
