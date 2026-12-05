---
'@bemoje/cli': major
---

The help is made anew for each render, and its settings are inherited.

- `renderHelp()` no longer shows the help as it was at the first render: an option, a subcommand or a setting added later is in it. The methods of `Help` compute each time.
- `helpConfiguration(cb)` keeps the callback and calls it with the `Help` of each render, of the root first, so a setting of a parent reaches its subcommands. It used to be called once, right away.
- New: `setHelp((cmd) => new MyHelp(cmd))` renders a command and the commands below it with a `Help` of your own.
- `@bemoje/decorators` is no longer a dependency.
