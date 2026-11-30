---
'@mono/array': minor
---

Added `arrTableToMarkdown`, which turns a table (an array of rows of strings, the first row being the header) into a markdown table with padded columns. It throws when the table is empty or its rows differ in length.
