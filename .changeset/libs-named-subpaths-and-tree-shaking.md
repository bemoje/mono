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

The package exports its subpaths by name, and a bundler can now leave out what a program does not use.

- `exports` names the package itself and one subpath for each file of the lib (`@bemoje/<name>/<function>`), where it had `./*`, which took any subpath. A subpath that names no file of the lib no longer resolves: import from the package itself, or from the subpath of the file. An editor now suggests the subpaths.
- Every subpath is still the whole package, which is built into one file. What a program gets of it is up to its bundler, and that works now: the built file no longer sets the name of each function and class with a call, which no bundler could remove. A program that imported one function got about 90% of the lib, with esbuild and with rollup. Now it gets that function and what it uses: a few percent of a lib of plain functions (`@bemoje/array`, `@bemoje/iter`, `@bemoje/object`, `@bemoje/string`). A lib that sets up its classes when it loads (`@bemoje/cli`, `@bemoje/decorators`, `@bemoje/map`, `@bemoje/terminal`) is still kept nearly whole.
