---
'@bemoje/devkit': minor
---

`build-lib` builds a lib as an ES module only: `lib/index.js`, its declaration file `lib/index.d.ts` and its source map `lib/index.js.map`, with no CommonJS files. The checks of the build change with it:

- attw checks the packed package with its profile `esm-only`, so that `require()` resolving to an ES module is not counted a problem.
- The built file is loaded by `import`, and by `require()` from CommonJS, as node 22.12 and later load an ES module. A lib that does not load with `require()`, such as one with top-level await, fails the build.
- The published package.json declares `engines.node` with the range of the root package.json, and `changeset status` counts a change of the root's `engines` among what every build reads.

`create-libs-workspace` writes a `tsup.config.mjs` that builds ESM only, without `cjsInterop`, `shims` and `noExternal` (which did nothing for a lib: every built file is the same without it), in the built-in template and in the template of `devkit.config.json`.

A lib can import a type from one of node's own modules by its `node:` name (`import type { InspectOptions } from 'node:util'`): `build-lib` hands those names to tsup as external. The declaration build failed on such an import, since tsup only knows the names without `node:`.
