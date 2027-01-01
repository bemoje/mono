---
'@bemoje/run': patch
---

On Windows, the exit of a process no longer fails when the status file of the job helper cannot be removed, as when the helper still writes it.
