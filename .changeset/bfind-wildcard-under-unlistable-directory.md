---
'@bemoje/bfind': patch
---

With `printScanErrors` on, a directory that cannot be listed for a wildcard of `rootdirs`, such as `X` in `X/*`, is named with the reason, instead of matching nothing without a word, and so is a directory after a wildcard that cannot be read, such as another user's `AppData` for `C:/Users/*/AppData`. A build now fails on an unexpected error while the wildcards are matched. A match of `rootdirs` whose path is too long to follow is left out instead of failing the build.
