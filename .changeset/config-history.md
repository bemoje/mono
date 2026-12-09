---
'@bemoje/config': minor
---

`ConfigHistory` keeps copies of a config file in a directory. With `new ConfigFile(schema, filepath, { history })`, every config loaded or saved is kept as a copy when it differs from the newest one. `reset()` keeps the config it replaces, and the new `restore(filepath)` replaces the config with a valid one from another file, such as a copy.
