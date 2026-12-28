---
'@bemoje/object': patch
---

- `className` and `constructorOf` take the class of an object from its prototype chain, no longer from a `constructor` property: `className({ constructor: 'a string' })` is `'Object'`, and `constructorOf(Child.prototype)` is `Child`, not its parent. For an object that has no class they throw a `TypeError` that says so.
- `getClassChain` and `getSuperClass` list no prototype objects for an object of another realm, whose chain ends in that realm's `Object`. An arrow, async or generator function that is no class is taken as an instance of its class, so the superclass of an arrow function is `Object`.
