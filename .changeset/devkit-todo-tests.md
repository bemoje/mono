---
'@bemoje/devkit': minor
---

The task `todo-tests` (`tt`) fails while a test file holds `it.todo`, `test.todo` or `describe.todo`, read from the syntax of the file. The gates `prepush`, `prepublish` and `ci` run it; `precommit` does not.
