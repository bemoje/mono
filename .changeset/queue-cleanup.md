---
'@bemoje/queue': patch
---

`fatalReason` says `Unknown error occurred.` where `onStateChange` throws something with no text: `null`, `undefined` and `''`. The package now depends on `@bemoje/fn`.
