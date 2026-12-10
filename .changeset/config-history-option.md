---
'@bemoje/config': major
---

The `history` option of `ConfigFile` is what a `ConfigHistory` is made of, `{ dirpath, max? }`, not an instance: `new ConfigFile(schema, filepath, { history: { dirpath } })`. The instance it makes is still `configFile.history`.
