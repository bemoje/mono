---
'@bemoje/object': patch
---

`getClassChain`, `getSuperClass` and `getSuperClasses` take the class of an object from its prototype chain, no longer from a `constructor` property set on it. For an object without a prototype they no longer throw: the chain is empty and the superclass is `Object`.
