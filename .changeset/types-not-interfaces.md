---
'@bemoje/cli': major
'@bemoje/fn': major
'@bemoje/fs': major
'@bemoje/prompt': major
'@bemoje/queue': major
'@bemoje/regex': major
'@bemoje/table': major
'@bemoje/template': major
---

Breaking: the interfaces that held only data are type aliases now, with the same names and members: `Argument` and `Option` of cli, `FunctionSpyOptions` and `WrapMethodsStrategy` of fn, `WalkDirectoryOptionsWithStats` and `WalkDirectoryOptionsWithoutStats` of fs, `SearchCheckboxConfig` of prompt, `QueueReport`, `RunControl` and `TaskReport` of queue, `RexecResult` of regex, `FormatAsStringTableOptions` of table and `TemplateOptions` of template.

Declaration merging (an `interface X {}` of your own that adds to one of them) no longer works: intersect instead, `type Mine = X & { ... }`.
