---
'@bemoje/devkit': patch
---

- `create-libs-workspace` names a new lib in the npm scope that the libs of the repo have (`@bemoje/<name>`), not after the name of the repo's root package.json, and its package.json has no `publishConfig.scope`.
- `list-import-statements` prints each import with the name of the lib's package.json.
