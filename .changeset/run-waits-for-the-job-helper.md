---
'@bemoje/run': patch
---

On Windows, stopping Git's bash or sh now ends what it started on a busy machine too: its first run waits for the job helper until it is ready, at most 20 s (before: 2 s), and no longer when the helper ends or does not start.
