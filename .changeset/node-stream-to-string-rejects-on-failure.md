---
'@bemoje/node': minor
---

`streamToString` rejects with the error of the stream when it fails, where it used to resolve to an empty string. This changes what was documented ("returns an empty string").
