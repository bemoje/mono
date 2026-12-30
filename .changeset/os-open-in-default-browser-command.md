---
'@bemoje/os': patch
---

`openInDefaultBrowserCommand` gives a command that works: `open` on macOS, `start "" <browser>` on Windows. The URL is quoted so that the shell runs and expands nothing in it, and one that would be read as an option throws. On Windows a program in the current directory that is named as the browser is not started in its place.
