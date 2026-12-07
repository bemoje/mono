---
'@bemoje/cli': minor
---

New: `setUnknownOptionsAsArguments()` on a command. The first option the command does not know, and every word after it, are arguments, as if `--` came before them: for a command that hands them on to another program. `argv` of the parse result has that `--`. Without it, such an option is an error, as before.
