---
'devkit': patch
---

The `tsup.config.mjs` that the template of a new lib writes imports `scripts/parseBarrelExportIndexFile.ts`: the helper is a TypeScript file now, where it was `parseBarrelExportIndexFile.mjs`.
