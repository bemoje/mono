---
'@bemoje/run': minor
---

First release. `run(target, args?, options?)` and `runSync` start a program, a file by its extension, the bin of a package, a script of the package.json, the package manager itself, or bash, sh, PowerShell, cmd or node code, with the options, subprocess, result and error of execa. Arguments are never escaped by hand, no window opens, ending the child ends every process it started, `ctrlC` says who gets Ctrl+C, and `onLine` is told each line as it comes.
