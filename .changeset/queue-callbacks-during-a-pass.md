---
'@bemoje/queue': patch
---

`AsyncDependencyQueue`: `onStateChange` can call `stop()`, `end()` and `invalidate()` on the queue it is told by.

- After such a call, the queue starts nothing that it took to be free to start before the call. It started the rest of the tasks it had lined up, so a task could run after `stop()`, after `run()` had resolved (while the report said it was not run), or before a dependency that had just been invalidated had run again.
- The same holds when `onStateChange` throws: the run ends, and no further task starts.
