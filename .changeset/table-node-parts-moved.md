---
'@bemoje/table': major
'@bemoje/terminal': minor
'@bemoje/fs': minor
'@bemoje/profiler': patch
---

The two parts of `@bemoje/table` that need node have moved, and the lib now also loads in a browser.

- `TableFormatter`, which formats a table for a terminal, is in `@bemoje/terminal`: import it from `@bemoje/terminal/TableFormatter`. `@bemoje/table` no longer exports it.
- `getHeadersFromCsvFile`, which reads a file, is in `@bemoje/fs`: import it from `@bemoje/fs/getHeadersFromCsvFile`. `@bemoje/table` no longer exports it.
- `@bemoje/table` keeps `formatAsStringTable`, `objectsToTable`, `iterateTableArrayAsObjects` and `parseCsvHeaderLine`, and depends only on `@bemoje/string`.
- `@bemoje/profiler` takes `TableFormatter` from `@bemoje/terminal`. What it prints is unchanged.
