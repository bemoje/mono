---
'@bemoje/cli': minor
---

`Command.addExample(commandLine, description?)` adds an example of a command: what follows its name on the command line (`'-v in.txt'`), and what it does. The help of a command lists last, under `Examples:`, its examples and those of the visible commands below it, each after the names of the commands from the root. `ICommand` has `examples`, and `Help` has `commandExamples`, `styleExampleTerm` and `styleExampleDescription`.
