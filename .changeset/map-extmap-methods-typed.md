---
'@bemoje/map': patch
---

The declaration file types the methods of `ExtMap` (`load`, `sortByKeys`, `valuesArray` and the rest): they were declared on a module that the built file does not have, so TypeScript did not see them.
