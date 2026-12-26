---
'@bemoje/run': patch
---

On Windows a GUI program shows its window, however it is started: it was hidden, as every child is, and one that is waited for could wait forever. `windowsHide` still decides when it is given. In the background no node process holds it: `pid` is its own.
