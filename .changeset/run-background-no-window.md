---
'@bemoje/run': patch
---

On Windows a child in the background, or `detached`, opens no window for what it starts, such as the program of a `.cmd` file: it has a hidden console, which it shares with them. A node process holds it, whose `pid` the subprocess tells.
