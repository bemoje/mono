---
'@bemoje/cli': patch
---

An action gets one parameter per argument of its command: an optional argument that is left out is `undefined`, where the options and the context took its place. `args` of the parse result and of the context holds that `undefined` too, so its length is always the number of arguments.

A word that names a property of every object (`constructor`, `toString`, `__proto__`) is read as any other: as a command it no longer crashes, `--__proto__` is an unknown option, and an option or a subcommand may have such a name.
