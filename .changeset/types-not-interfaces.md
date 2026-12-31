---
'@bemoje/cli': patch
'@bemoje/fn': patch
'@bemoje/fs': patch
'@bemoje/prompt': patch
'@bemoje/queue': patch
'@bemoje/regex': patch
'@bemoje/table': patch
'@bemoje/template': patch
---

The object types that hold only data are declared with `type` in place of `interface`, with the same names and members: `Argument` and `Option` of cli, `FunctionSpyOptions` and `WrapMethodsStrategy` of fn, `WalkDirectoryOptionsWithStats` and `WalkDirectoryOptionsWithoutStats` of fs, `SearchCheckboxConfig` of prompt, `QueueReport`, `RunControl` and `TaskReport` of queue, `RexecResult` of regex, `FormatAsStringTableOptions` of table and `TemplateOptions` of template. Declaration merging can no longer add members to them.
