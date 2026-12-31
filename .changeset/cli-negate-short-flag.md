---
'@bemoje/cli': minor
---

`negate: true` on a boolean option shows `--[no-]<name>` in the help, and gives a lowercase short flag an uppercase one that turns the flag off: `-i, -I, --[no-]interactive`. No other option can have that letter. New: `negatingShortOf(option)` gives it.
