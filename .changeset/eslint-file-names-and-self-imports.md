---
'@bemoje/eslint': major
---

`one-named-export`: the option `matchFilename` is `true` by default, so the one name is the file's name. Set it to `false` to count only the names.

The rule `no-self-imports` (and its entry `enforceNoSelfImports`): a file imports its own package by a relative path, not by the package's name or a subpath of it. With `--fix`, the path of the file that the package's `exports` name, where it is there. The recommended config has it as an error.

A failure to read a package.json other than its absence is thrown as an Error, a thrown value that is no Error as its `cause`.

The rule `no-bare-rethrow` (and its entry `enforceNoBareRethrow`): a caught value is not thrown on as it is, as it may be no Error. The recommended config has it as an error.
