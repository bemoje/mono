---
'@bemoje/cli': patch
'@bemoje/excel': patch
'@bemoje/is': patch
'@bemoje/node': patch
'@bemoje/path': patch
'@bemoje/prompt': patch
'@bemoje/template': patch
'@bemoje/terminal': patch
---

A readonly array or record can be handed to the functions and methods that only read it, with no cast: among them `writeExcelFile`, `ensureThat`, `argvHasHelpFlag`, `formatTableForTerminal`, `hasBasename`, `hasExtname`, and the item lists of `Help`.

`Help.styleAncestorPath` of cli leaves the array it is given as it was, where it took its last part off.
