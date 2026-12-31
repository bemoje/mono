---
'@bemoje/fs': patch
---

`resolveDirpathGlobs` tells `onUnresolvable` of a link that leads to nothing or into a loop with the newer glob too (15.0.20), which leaves such a link out by itself, so that nothing was told of it.
