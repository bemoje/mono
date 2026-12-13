---
'@bemoje/devkit': major
---

The tasks `precommit`, `prepush` and `prepublish` are gone, and so are `dk tasks precommit` and `dk tasks prepush` (and their aliases `prec`, `prep`). A gate is a `dk run` with its list of tasks, a script of the root package.json:

```
dk run install empty-files dash-chars index-ts missing-dependencies readme eslint prettier typecheck --fix
dk run install empty-files dash-chars index-ts missing-dependencies readme eslint prettier typecheck knip platform-check test --fix
dk run install empty-files dash-chars index-ts missing-dependencies readme eslint prettier typecheck knip platform-check coverage --fix --force
dk run install eslint prettier typecheck knip platform-check coverage --force
```

The first is the gate before a commit, with no test; the second adds the checks and the tests that a change affects; the third runs all the tests with coverage in place of those; the last only checks.

`missing-tsdoc-files` (`dk tasks missing-tsdoc-files`, `mtf`) is gone: ESLint checks that each value export of a lib has a TSDoc summary (`jsdoc/require-jsdoc`, `jsdoc/require-description`), and `bemoje/one-named-export` that it has a file of its own.

`workspace-imports` (`dk tasks workspace-imports`, `wsi`) is gone: ESLint reports an import of a workspace by its own name, a subpath too, and fixes it (`bemoje/no-self-imports`).

`coverage` stops at its first failing test (`--bail 1`). `test` prints with vitest's `agent` reporter, where it printed a dot for each test.
