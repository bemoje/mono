---
'@bemoje/devkit': patch
---

`build-readme` looks for the coverage summary before it writes anything. When the summary was missing, it had already rewritten the README of some libs by the time it failed, and left them unformatted.
