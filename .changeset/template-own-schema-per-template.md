---
'@bemoje/template': patch
---

`Template.createSchema` returns a schema of its own, with that template as its default, so templates that share a strategy no longer give each other's template. The `templateSchema` of the strategy is no longer changed.
