---
'@mono/array': patch
'@mono/cli': patch
'@mono/composition': patch
'@mono/is': patch
'@mono/iter': patch
'@mono/monorepo': patch
'@mono/node': patch
'@mono/object': patch
'@mono/os': patch
'@mono/profiler': patch
'@mono/queue': patch
'@mono/string': patch
'@mono/table': patch
'@mono/tscode': patch
'@mono/types': patch
---

Internal refactoring only, for the rules of a newer `eslint-plugin-unicorn`: an `if`/`else` that only picks one of two values is written as a conditional expression. No change in behaviour or in the API.
