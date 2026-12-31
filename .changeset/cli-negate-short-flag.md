---
'@bemoje/cli': major
---

Breaking: with `negate: true`, a lowercase short flag now has an uppercase one that turns the flag off: `-i, -I, --[no-]interactive`. Adding another option with that letter throws, and a built-in one, as `-V` of `--version`, gives it up. New: `negatingShortOf(option)`.
