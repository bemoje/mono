---
'@bemoje/bfind': patch
---

`bfind index -c` counts the extension of every path it indexes, also of one that is no regular file, as a link: the counts add up to the files indexed.
