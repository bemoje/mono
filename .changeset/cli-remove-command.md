---
'@bemoje/cli': major
---

`command()` is removed: it returned the subcommand but left it out of the type of the parent. Use `addCommand()`, whose callback is now optional: `cli.addCommand('build').commands.build` is what `cli.command('build')` was.
