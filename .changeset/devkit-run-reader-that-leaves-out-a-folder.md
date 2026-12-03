---
'@bemoje/devkit': patch
---

`dk run` no longer makes a task wait for one that writes into a folder the first leaves out. Where the folder a task writes in is not there yet, every task whose globs could match a file in it waits for the writer. A task that leaves that folder out as a whole (`'!out/**'`) could not read from it, and waited all the same, because only the globs that take files were looked at.
