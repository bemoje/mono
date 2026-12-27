---
'@bemoje/object': patch
---

With `includeSelf: true`, `getClassChain` and `getSuperClasses` list `Object` once for `Object` itself and for a plain object, not twice.
