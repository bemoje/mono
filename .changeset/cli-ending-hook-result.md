---
'@bemoje/cli': minor
---

What an option hook that ends the run (`ends: true`) returns is what `execute()` gives back; it gave undefined. A hook may return a value of any type (`HookActionHandler` returned `void`). What a hook that does not end the run returns is ignored, as before.
