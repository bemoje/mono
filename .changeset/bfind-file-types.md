---
'@bemoje/bfind': minor
---

File types, those of ripgrep: `-t ts|css` searches only files of those types, `ignoreTypes` of the config leaves them out of the index, and `types` adds types of your own, replaces one, or removes one with `[]`. `bfind config types` lists them. Files without an extension are indexed too, so `-t make` or `-t license` finds `Makefile` and `LICENSE`.
