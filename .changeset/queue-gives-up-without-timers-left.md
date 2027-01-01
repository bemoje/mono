---
'@bemoje/queue': patch
---

Giving up on a task that does not stop clears its other pending timers, so none keeps the process alive after `run()` has resolved.
