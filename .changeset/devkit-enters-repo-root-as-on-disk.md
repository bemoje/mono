---
'@bemoje/devkit': patch
---

Commands run in the repo root as it is written on disk: started from a folder in another case (`c:/` for `C:/`, as VS Code starts a terminal), vitest loaded itself twice and no test ran.
