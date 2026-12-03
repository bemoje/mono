---
'@bemoje/devkit': minor
---

- `run` takes `--fix` (`-x`): each task that can repair what it checks does so. Without it, every task only checks: `fix-empty-files`, `fix-dash-chars`, `fix-index-ts`, `fix-workspace-imports` and `fix-missing-dependencies` fail and name what they would fix, and `install` installs from the lockfile as it is.
- One task where there were two: `eslint` (was `eslint-check` and `eslint-fix`), `prettier` (was `prettier-check` and `prettier-fix`) and `install` (was `install` and `install-frozen`).
- `prepublish` also runs the five `fix-*` tasks, as checks.
