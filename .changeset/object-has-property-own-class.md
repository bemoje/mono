---
'@bemoje/object': patch
---

`hasProperty` and `hasPrototypeChainProperty` search the real prototype chain: they now find a method of the object's own class, and answer `false` instead of throwing for an object without a prototype. For a class or function they search its own chain (inherited statics), no longer the members of its instances.
