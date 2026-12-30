---
'@bemoje/bfind': patch
---

With `printScanErrors` on, a search directory of `rootdirs` that cannot be read is named with the reason, instead of being left out without a word. A build that cannot save the index no longer leaves its unfinished directory behind, so they do not pile up on a full disk. A build now fails on an unexpected error, such as an I/O error, while it reads a directory of `PATH` or follows a link, instead of leaving files out of the index.
