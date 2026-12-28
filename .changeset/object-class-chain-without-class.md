---
'@bemoje/object': patch
---

`getClassChain` and `getSuperClass` take the class of an object, and its superclasses, from its prototype chain, no longer from a `constructor` property set on it. They find a superclass that was given with `util.inherits`, and no `Object` for a class that extends `null`. For an object without a prototype they no longer throw: the chain is empty and the superclass is `undefined`.
