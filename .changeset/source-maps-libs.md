---
'@mono/array': patch
'@mono/cli': patch
'@mono/composition': patch
'@mono/config': patch
'@mono/crypto': patch
'@mono/date': patch
'@mono/decorators': patch
'@mono/eslint': patch
'@mono/fn': patch
'@mono/fs': patch
'@mono/is': patch
'@mono/iter': patch
'@mono/map': patch
'@mono/monorepo': patch
'@mono/node': patch
'@mono/number': patch
'@mono/object': patch
'@mono/os': patch
'@mono/path': patch
'@mono/profiler': patch
'@mono/prompt': patch
'@mono/queue': patch
'@mono/regex': patch
'@mono/stacktrace': patch
'@mono/string': patch
'@mono/table': patch
'@mono/template': patch
'@mono/terminal': patch
'@mono/tschema': patch
'@mono/tscode': patch
'@mono/types': patch
---

The package now includes source maps (`index.js.map` and `index.cjs.map`) that hold the TypeScript source. A debugger shows that source, and with `node --enable-source-maps` the stack trace of an error names the line in it.
