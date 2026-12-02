---
'@bemoje/devkit': patch
---

The builds and `changeset status` count `tsup.config.base.mjs` in the repo root as something every build reads, next to the root tsconfig files: a change to it makes every lib's build stale, and the status lists it. It is for a repo where the `tsup.config.mjs` of each lib spreads one shared base.
