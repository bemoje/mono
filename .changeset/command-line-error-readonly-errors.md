---
'@bemoje/cli': major
---

Breaking: `CommandLineError.errors` is a `readonly string[]`: it takes no `push` or `sort`, and is not accepted where a `string[]` is asked. Copy it first: `[...error.errors]`.
