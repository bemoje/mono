---
'@bemoje/object': major
---

`getClassChain` leaves out the target's own class for `Object` and a plain object too: their chain is `[]`, where it was `[Object]`. With `includeSelf: true` it lists `Object` once, not twice. `getSuperClass` gives `undefined` where there is no superclass, where it gave `Object`.
