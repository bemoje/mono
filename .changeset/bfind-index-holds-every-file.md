---
'@bemoje/bfind': patch
---

The index holds every file: some were left out without a word, among them hard links and, on Windows, files that share their name with another. Its order is now the same for the same files. An index built before is built anew at the next search.
