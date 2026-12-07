---
'@bemoje/cli': minor
---

New: `setFirstArgumentEndsOptions()` on a command. Its first argument, and every word after it, are arguments, as if `--` came before it, also an option that the command knows: for a command whose words go to another program as they are. `argv` of the parse result has that `--`.
