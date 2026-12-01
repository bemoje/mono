---
'@bemoje/devkit': patch
---

`create-workspace` writes a new lib the way the existing libs are set up: a `tsup.config.mjs` that bundles from the single entry `src/index.ts`, a `build` script that runs through `tsx`, and an `npmPublish` script that calls `scripts/npmPublish.sh`. Before, it wrote the older per-file build, which no lib uses any more.
