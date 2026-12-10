---
'@bemoje/prompt': minor
'@bemoje/bfind': patch
'pkg-runner': patch
---

`isCancel` of `@bemoje/prompt` tells whether a prompt of it was cancelled. bfind and pkg-runner ask it: Ctrl+C in their prompt was not taken for a cancel where clack was loaded twice, as when they run from source in a folder whose drive letter is lower case.
