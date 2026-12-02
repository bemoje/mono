---
'@bemoje/regex': patch
---

The built files import node's own modules without the `node:` prefix: `util` where it was `node:util`.
