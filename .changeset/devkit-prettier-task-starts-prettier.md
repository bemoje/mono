---
'@bemoje/devkit': patch
---

The `prettier` task starts Prettier itself, with its arguments in the task. It no longer runs the scripts `prettier-check:files` and `prettier-fix:files` of the root package.json, so a repo needs neither.
