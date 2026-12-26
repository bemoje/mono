---
'@bemoje/run': patch
---

On Windows a `timeout`, `cancelSignal` or `kill()` ends everything that Git's bash or sh started, also when the thread was busy right after the start. Some of it could be left running, and the run then never settled.
