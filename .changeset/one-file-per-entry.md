---
'@bemoje/cli': patch
'@bemoje/cli-config': patch
'@bemoje/config': patch
'@bemoje/crypto': patch
'@bemoje/date': patch
'@bemoje/decorators': patch
'@bemoje/eslint': patch
'@bemoje/excel': patch
'@bemoje/fn': patch
'@bemoje/fs': patch
'@bemoje/is': patch
'@bemoje/iter': patch
'@bemoje/matrix': patch
'@bemoje/md': patch
'@bemoje/node': patch
'@bemoje/number': patch
'@bemoje/object': patch
'@bemoje/os': patch
'@bemoje/path': patch
'@bemoje/pdf': patch
'@bemoje/prompt': patch
'@bemoje/queue': patch
'@bemoje/regex': patch
'@bemoje/run': patch
'@bemoje/spreadsheet': patch
'@bemoje/stacktrace': patch
'@bemoje/string': patch
'@bemoje/table': patch
'@bemoje/tags': patch
'@bemoje/template': patch
'@bemoje/terminal': patch
'@bemoje/text': patch
'@bemoje/tschema': patch
'@bemoje/types': patch
---

Each subpath of the package is a file of its own, where every one was the whole package in one file. A bundler that is given one function now takes that function and what it uses: from `@bemoje/iter`, esbuild takes 92 bytes for `toObject`, minified, where it took the whole package, 11 KB. In node, an import of a subpath loads only the files it needs.

- An import of the package itself (`@bemoje/iter`) loads every one of those files, so in node it takes longer than it did, about 0.4 ms a file on Windows: 30 ms in place of 3 ms for `@bemoje/iter`, 27 in place of 14 for `@bemoje/is`. An import of a subpath takes 3 to 5 ms for either. Where start time counts, import the subpaths.
- Code and state that functions share still load once, whichever way they are imported.
- A subpath exports only its own name: `import { filter } from '@bemoje/iter/map'`, which worked, now fails. Import each name from its own subpath, or from the package.
- The README lists the types of the package too.
