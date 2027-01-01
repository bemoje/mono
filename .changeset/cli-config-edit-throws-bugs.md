---
'@bemoje/cli-config': patch
---

`config edit` throws an error that is no failure of the config, as a bug in the code, in place of logging it and opening the editor.
