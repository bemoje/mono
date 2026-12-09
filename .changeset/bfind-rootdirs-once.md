---
'@bemoje/bfind': patch
---

Every entry of `rootdirs` is a glob: a path is one too, unless its name has glob syntax (`data[1]` is written `data[[]1]`). Entries that name one folder in another case or with other slashes (`c:/x`, `C:\x\`, `C:/X` on Windows) are indexed once, not once for each.
