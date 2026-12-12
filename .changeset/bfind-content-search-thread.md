---
'@bemoje/bfind': minor
---

The contents of files (`-t`) are searched in a thread of its own, so the prompt is never held up: not by a regex that takes long, and not by many files. A file in which a regex takes longer than 200 ms is skipped: the prompt says how many were (`2 files skipped: a regex took too long in them`), and `-I` says it on stderr. While a search of the contents has found nothing yet, the prompt keeps showing what was found before. The first search of the contents in a run waits about 40 ms for the thread to start: it loads only the search of the contents, not the rest of bfind.
