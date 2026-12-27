---
'@bemoje/object': patch
---

- `className` and `constructorOf` take the class of an object from its prototype chain, no longer from a `constructor` property: `className({ constructor: 'a string' })` is `'Object'`, and `constructorOf(Child.prototype)` is `Child`, not its parent. For an object that has no class they throw a `TypeError` that says so.
- `getClassChain`, `getSuperClass` and `getSuperClasses` list no prototype objects for an object of another realm, whose chain ends in that realm's `Object`, or for an async or generator function.
