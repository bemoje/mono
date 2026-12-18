---
'@bemoje/terminal': patch
---

`confirmPrompt` rejects when stdin ends before an answer, as with no terminal (`< /dev/null`), where it waited for ever and the process ended with exit code 0.
