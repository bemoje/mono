---
'@bemoje/array': major
'@bemoje/cli': major
'@bemoje/composition': major
'@bemoje/config': major
'@bemoje/crypto': major
'@bemoje/date': major
'@bemoje/decorators': major
'@bemoje/eslint': major
'@bemoje/fn': major
'@bemoje/fs': major
'@bemoje/is': major
'@bemoje/iter': major
'@bemoje/map': major
'@bemoje/monorepo': major
'@bemoje/node': major
'@bemoje/number': major
'@bemoje/object': major
'@bemoje/os': major
'@bemoje/path': major
'@bemoje/profiler': major
'@bemoje/prompt': major
'@bemoje/queue': major
'@bemoje/regex': major
'@bemoje/stacktrace': major
'@bemoje/string': major
'@bemoje/table': major
'@bemoje/template': major
'@bemoje/terminal': major
'@bemoje/tschema': major
'@bemoje/tscode': major
'@bemoje/types': major
---

The package is an ES module only. The CommonJS build is gone: there is no `lib/index.cjs`, `lib/index.cjs.map` or `lib/index.d.cts` any more, and the `module` field is gone, since `main` now points to the ES module, `lib/index.js`. The package holds `lib/index.js`, its declaration file `lib/index.d.ts` and its source map `lib/index.js.map`.

- `import` works as before, of the package and of a subpath (`@bemoje/<name>/<function>`).
- `require()` still works on node 22.12 and later, where node loads an ES module with `require()`. On an older node, `require()` of the package fails: use `import()` there.
- TypeScript finds the types under `"module": "nodenext"` and `"moduleResolution": "bundler"`. Under `nodenext`, a CommonJS file gets them with TypeScript 5.8 and later, the first to know that `require()` loads an ES module.
- The package.json declares `"engines": { "node": ">=24" }`, the versions of node it is built and tested with.
