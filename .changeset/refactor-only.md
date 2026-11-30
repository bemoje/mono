---
'@mono/fn': patch
'@mono/fs': patch
'@mono/is': patch
'@mono/object': patch
'@mono/queue': patch
'@mono/string': patch
'@mono/template': patch
'@mono/tscode': patch
---

Internal refactoring only: callbacks that do nothing but return a value are written as arrow functions without a body. No change in behaviour or in the API.
