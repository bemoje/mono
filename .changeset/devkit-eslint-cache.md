---
'@bemoje/devkit': patch
---

The `eslint` task runs ESLint with its cache, by content, in `.cache/eslint/.eslintcache`: a file that did not change is not linted again.
