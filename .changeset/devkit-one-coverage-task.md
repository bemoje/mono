---
'@bemoje/devkit': major
---

The tasks `test-coverage` and `missing-coverage-files` are one task, `coverage` (alias `cov`): it runs every test with coverage, then fails for a file that is not covered in full. A run given arguments for vitest is not checked.
