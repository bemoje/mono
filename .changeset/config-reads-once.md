---
'@bemoje/config': minor
---

`ConfigFile.load` reads the config, its schema and the newest copy of its history once each: `JsonFileStrategy` keeps what it read (`text`) and a save after a load does not read the file again, and `ConfigHistory.add` takes the content of the file, so that it is not read. `JsonFileStrategy.save` without a load before it always writes.
