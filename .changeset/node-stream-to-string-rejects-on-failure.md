---
'@bemoje/node': major
---

`streamToString` rejects with the error of the stream when it fails, where it used to resolve to an empty string. A caller that relied on `''` must catch the rejection.

It also decodes the bytes once, so a character split across two chunks is kept.

`toError` moved to `@bemoje/object`: import it from `@bemoje/object/toError`.
