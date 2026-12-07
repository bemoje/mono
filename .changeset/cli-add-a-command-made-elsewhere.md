---
'@bemoje/cli': minor
---

New: `command()` and `addCommand()` take a command that was made elsewhere (`new Command(name)`) as a third parameter, after the callback, and add that one in place of a new one. It gets the name given and inherits `--help` and `--debug` in place of its own. It is refused when it is a subcommand already, or when an option or an alias of it is taken there.
