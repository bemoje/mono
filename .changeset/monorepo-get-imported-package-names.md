---
'@bemoje/monorepo': minor
---

New: `getImportedPackageNames(filepaths, baseDir?)` lists the names of the packages that the given files import, read with dependency-cruiser: every `import`, `import()`, `require()` and type import, in the files and in the files they import by relative path. The modules of node are left out, and a package is named whether it is installed or not.

Unlike `createDependencyGraph` it also reads built files (a `dist` directory, declaration files), so it tells what a published package has to list as its dependencies.
