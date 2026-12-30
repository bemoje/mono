---
'@bemoje/eslint': minor
---

New rule `no-unchecked-fs-writes`: the path of every call that writes or removes through `fs`, `fs/promises` or `fs-extra` comes straight from a function that checks it, which the options name. It is in no config: register `bemojePlugin` and turn it on.
