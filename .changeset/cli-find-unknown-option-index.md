---
'@bemoje/cli': minor
---

New `findUnknownOptionIndex(cmd, argv)`: the index of the first word that reads as an option and is none of the command's (its own and those it inherits), or -1. The value of an option that takes one is skipped, and nothing after `--` is looked at. A caller can end the options there to hand the rest on to another program.
