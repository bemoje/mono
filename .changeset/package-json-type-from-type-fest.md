---
'@bemoje/types': major
'@bemoje/monorepo': major
---

`PackageJson` is the type of type-fest now: every field that npm, node, TypeScript and yarn know, in each form they allow, and any other key as JSON. In `@bemoje/monorepo` it is the type of `Workspace.packageJson`.

The type it replaces had 28 fields, some of them narrower than a package.json allows. What differs for code that reads one:

- `workspaces` is the list of patterns or the object `{ packages, nohoist }`. It was the list only.
- `repository`, `author` and `bugs` are a string or an object, and `funding` can also be a list of those. Each was one of the two.
- The values of `dependencies`, `devDependencies`, `peerDependencies` and `scripts` are `string | undefined`.
- A key that is not a known field is JSON (`JsonValue | undefined`), where it was a compile error.
- New among the known fields: `exports`, `files`, `sideEffects`, `publishConfig`, `peerDependenciesMeta`, `optionalDependencies` and the rest.
