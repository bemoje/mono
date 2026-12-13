---
'@bemoje/devkit': major
---

The `readme` task writes the root README.md in place, between `<!-- NAME_START generated, overwritten -->` and `<!-- NAME_END -->` tags, as it does the exports of a lib: no template file, and the rest of the README stays as it is written. The README of a lib needs the new start tag.
