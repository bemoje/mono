---
'@bemoje/monorepo': patch
---

`createDependencyGraph` and `getImportedPackageNames` throw when dependency-cruiser cannot read TypeScript files, which is when the `typescript` package is not installed where dependency-cruiser is. They returned a result without any dependency in it, as if the files imported nothing.
