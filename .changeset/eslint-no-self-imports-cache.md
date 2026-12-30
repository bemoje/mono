---
'@bemoje/eslint': patch
---

`no-self-imports` is faster: a `package.json` is read and parsed again only when it has changed. It reports and fixes the same.
