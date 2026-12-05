---
'@bemoje/devkit': patch
---

The tasks `eslint`, `test`, `test-coverage`, `typecheck` and `knip` of `dk run` start their tool themselves, with every argument in the task, as `prettier` does. They no longer run the scripts `eslint-check:no-cache`, `eslint-fix:no-cache`, `test`, `test-coverage`, `typecheck` and `knip-check` of the root package.json, so a repo needs none of them. The task `knip-check` is named `knip`. A list of files may take 30,000 characters before folders stand in for files (it was 7,000).
