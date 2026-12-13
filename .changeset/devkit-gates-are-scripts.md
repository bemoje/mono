---
'@bemoje/devkit': major
---

The tasks `precommit`, `prepush` and `prepublish` are gone, and so are `dk tasks precommit` and `dk tasks prepush` (and their aliases `prec`, `prep`). A gate is a `dk run` with its list of tasks, a script of the root package.json:

```
dk run install empty-files dash-chars index-ts workspace-imports missing-dependencies readme eslint prettier typecheck --fix
dk run install empty-files dash-chars index-ts workspace-imports missing-dependencies readme eslint prettier typecheck missing-tsdoc-files knip platform-check test --fix
dk run install empty-files dash-chars index-ts workspace-imports missing-dependencies readme eslint prettier typecheck missing-tsdoc-files knip platform-check coverage --fix --force
dk run install eslint prettier typecheck knip platform-check coverage --force
```

The first is the gate before a commit, with no test; the second adds the checks and the tests that a change affects; the third runs all the tests with coverage in place of those; the last only checks.

`coverage` stops at its first failing test (`--bail 1`). `test` prints with vitest's `agent` reporter, where it printed a dot for each test.
