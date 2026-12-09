---
'@bemoje/bfind': patch
---

Entries of `rootdirs` that name one folder in another case or with other slashes (`c:/x`, `C:\x\`, `C:/X` on Windows) are indexed once, not once for each.
