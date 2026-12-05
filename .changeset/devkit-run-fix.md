---
'@bemoje/devkit': minor
---

- `run` takes `--fix` (`-x`): each task that can repair what it checks does so. Without it, every task only checks: `empty-files`, `dash-chars`, `index-ts`, `workspace-imports` and `missing-dependencies` fail and name what they would fix, `readme` fails and names each README that is not as it would be written, and `install` installs from the lockfile as it is. No task has `fix-` or `build-` in its name: what a task does depends on `--fix`.
- One task where there were two: `eslint` (was `eslint-check` and `eslint-fix`), `prettier` (was `prettier-check` and `prettier-fix`) and `install` (was `install` and `install-frozen`).
