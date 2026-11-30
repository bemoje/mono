---
'@mono/eslint': patch
---

Declared `eslint` and `typescript` as peer dependencies. The published package left them out, so a package manager warned on every install that it does not provide what `@typescript-eslint/utils` asks for.
