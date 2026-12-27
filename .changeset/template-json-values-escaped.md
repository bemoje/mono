---
'@bemoje/template': patch
---

A value can no longer change the structure of what `JsonFileTemplateStrategy` renders, and an option that no placeholder can name is reported.

- Security: a value is escaped, so it renders as the exact text it is. A value with a double quote or a newline made `render` throw a `SyntaxError`, a backslash was read as an escape, and a crafted value could add or change keys.
- `render` throws when a placeholder in a key renders a key that its object already has, instead of letting the last one win.
- `new Template` throws for an option with a name that holds anything but `A-Z`, `a-z`, `0-9` and `_`, such as `a-b`, instead of leaving `{{a-b}}` in the output.
- A `TemplateStrategy` of your own may have an `escapeValue` method, which escapes each value before it is put in.
