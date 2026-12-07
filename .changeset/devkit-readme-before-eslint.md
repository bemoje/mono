---
'@bemoje/devkit': patch
---

With `fix`, the `readme` task runs after `empty-files` and `dash-chars` and before `eslint` and `prettier`, so the README it writes is formatted in the same run.
