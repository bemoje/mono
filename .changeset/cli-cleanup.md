---
'@bemoje/cli': patch
---

`runCli` logs `Unknown error occurred.` where what was thrown has no text: `null`, `undefined` and `''`. It logged `null`, `undefined` and nothing. The package now depends on `@bemoje/object`.
