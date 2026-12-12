---
'@bemoje/cli': minor
---

`addCommand()` takes the aliases of a subcommand before its name, each before a `|`: `addCommand('s | search', ...)` is `addCommand('search', ...)` with `.addAliases('s')`. The subcommand is typed by its name, as is the type parameter `Name` of `addCommand`.
