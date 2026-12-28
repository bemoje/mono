---
'@bemoje/fs': patch
---

- `getHeadersFromCsvFile` keeps an empty first and last name of a header that is separated by tabs: `'\tname\t'` gives `['', 'name', '']`, where it gave `['name']`.
- `getHeadersFromCsvFile` and `readFileFirstLine` close the file. One that was longer than what they read stayed open.
