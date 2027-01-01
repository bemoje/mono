---
'@bemoje/bfind': patch
---

The index holds every file: some were left out without a word, among them hard links, files with the name of an ignored directory (`dist`) and, on Windows, files that share their name with another. A volume mounted inside itself is indexed once. A failing disk behind a link or in the `PATH` no longer stops a build. The order is now the same for the same files. An index built before is built anew at the next search.
