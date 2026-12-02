---
'@bemoje/devkit': minor
---

New command `fix-all`: runs the fix commands one after the other, for every workspace: `fix-empty-files`, `fix-dash-chars`, `fix-workspace-imports`, `fix-index-ts` and `fix-missing-dependencies`. With `--yes` the two that ask before they change something do not ask.

The `tsup.config.mjs` of a new lib has a comment line that names the type of its config.
