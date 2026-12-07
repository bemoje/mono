---
'@bemoje/monorepo': major
'@bemoje/devkit': major
---

The tsup config of a lib is `tsup.config.ts`, where it was `tsup.config.mjs`: `build-lib` builds with it, `create-libs-workspace` writes it, and the changeset status counts a change of it (`WorkspaceBuildFile.tsupConfig`). Rename the config of each lib; as TypeScript it is typechecked with the rest of the repo.
