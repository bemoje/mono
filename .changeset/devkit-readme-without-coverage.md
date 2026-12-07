---
'@bemoje/devkit': patch
---

The root README.md that the task `readme` writes no longer shows the test coverage, so the task no longer waits for `test-coverage`: it runs with the fixers, after Prettier.
