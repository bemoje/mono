---
'@bemoje/monorepo': minor
'@bemoje/devkit': minor
---

The package.json that a lib is published with exports the subpaths that the lib's own package.json exports.

- `@bemoje/monorepo`: `createLibPublishedPackageJson` writes `exports` for the package itself and for each subpath in the `exports` of the lib's package.json, all to the one built file, where it wrote `.` and `./*`. A lib that declares no `exports` gets the package itself only. `getPackageJsonPublishedFields` gives `exports` among the fields of a lib, so `getChangesetStatus` counts a change of it as unreleased.
- `@bemoje/devkit`: `build-lib` writes that package.json, and `changeset status` counts a change in a lib's `exports`. `build-lib` also fails when the built file sets the names of its functions and classes with `__name(...)` calls, which stop a bundler from leaving out what a program does not use. tsup writes them when `emitDecoratorMetadata` is on in the tsconfig, which the tsconfig of this repo no longer has.
