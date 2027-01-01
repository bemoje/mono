---
'@bemoje/cli': major
---

The `env` of an option is gone, and the core reads no environment. What an option that is not typed has is now a list that plugins add to: `addValueSource` of a command, and `defaultOf(option, cmd)` says what that gives. A list that adds to its default also takes that of each source when it is typed; a source with `replacesDefault` takes the place of the default in place of adding to it.

New: the plugin `env({ prefix })` of `@bemoje/cli/env` gives each option an environment variable, as `APP_SERVE_PORT`. The help names no variable, but ends with one line that says the rule, and shows `(default: from environment)` without the value. An option refuses a value of a source with `assertSourceValue`, and the error names the source. Also new: `isConfigurable`, `findDeclaringCommand`, and `whenComplete` of a command, which is called once after every `beforeRead` of the tree. An option with `variablePerCommand` has a variable of each command that has it, and the nearest one that is set counts.
