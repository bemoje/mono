---
'@bemoje/cli': minor
---

New: `simplifyOptions(parsed, options, otherwise)` gives the fewest options that have the same effect as the typed ones. `toArgv` then writes the shortest command line that does the same. `otherwise` holds the value that each option has when it is not typed, by name: an option that is turned off is left out, unless it would be on without that.
