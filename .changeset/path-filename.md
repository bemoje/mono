---
'@bemoje/path': minor
---

`filename(file)`: the name of a file without its extension. `suffixFilename` now puts the suffix before the last extension: `a.b.ext` becomes `a.b-old.ext`, where it was `a-old.b.ext`. A name with one extension gives what it gave.
