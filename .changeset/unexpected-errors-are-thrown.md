---
'@bemoje/run': patch
'@bemoje/os': patch
'@bemoje/cli-config': patch
'@bemoje/bfind': patch
---

An error that comes from a bug is thrown, where it was taken for "nothing there" and passed over in silence: in `findPackageManagerOfDirectory` of run, `isLinuxProgramInstalled` of os, `config history` of cli-config, and the reading of the config, the index lock and the files searched of bfind. A file that is missing, locked or not valid is handled as before.
