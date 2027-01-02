---
'@bemoje/cli-config': patch
---

`config edit` throws an error that is not about the config, which is a bug. It no longer logs such an error and opens the editor.
