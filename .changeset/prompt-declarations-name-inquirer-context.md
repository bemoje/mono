---
'@bemoje/prompt': patch
---

The declarations of `searchCheckbox` import its `context` type from `@inquirer/type`, a dependency now, so they resolve when installed.
