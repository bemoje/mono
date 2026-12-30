---
'@bemoje/cli': patch
'@bemoje/stacktrace': patch
'@bemoje/bfind': patch
'@bemoje/open-repo': patch
'pkg-runner': patch
'linkedin-resume': patch
---

Output to a pipe or a file has no color. `FORCE_COLOR=1` keeps it, also where `NO_COLOR` is set.
