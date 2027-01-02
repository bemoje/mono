---
'@bemoje/cli': major
---

`@bemoje/cli` reads no environment variables by itself any more, and the setting `env` of an option is gone. An option that is not typed gets its value from value sources, which plugins add with `addValueSource` of the plugin builder that `use` passes to them.

- `defaultOf(option, cmd)` gives the value that an option has when it is not typed.
- A list that adds to its default also gets the values of each source, also when it is typed. When a source has `replacesDefault`, its value replaces the default.

New:

- The plugin `env({ prefix })` of `@bemoje/cli/env` gives each option an environment variable, such as `APP_SERVE_PORT`. The help no longer shows a variable for each option: it ends with one line that gives an example, and shows `(default: from environment)` without the value.
- `assertSourceValue` of an option refuses a value of a source. The error names the source.
- `isConfigurable` and `findDeclaringCommand`.

The errors, the help and what `completion install` and `uninstall` print are worded anew.
