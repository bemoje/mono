---
'@bemoje/array': patch
---

`arrTableToMarkdown` no longer writes a broken table: a `|` in a cell is written `\|`, a line break `<br>`, and a column of empty cells gets a separator. It throws for a table without columns.
