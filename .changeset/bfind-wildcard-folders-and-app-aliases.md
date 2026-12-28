---
'@bemoje/bfind': patch
---

With `printScanErrors` on, a folder that a wildcard of `rootdirs` matches and that cannot be read is named with the reason, as one named directly. Such a folder that is in use or on a share that cannot be reached no longer fails the build. The app execution aliases of Windows, such as `winget.exe` and `wt.exe`, are now indexed.
