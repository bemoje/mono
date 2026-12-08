---
'@bemoje/config': major
---

`JsonFileStrategy.load()`, and with it `ConfigFile.load()` and `ConfigFile.update()`, throw for a file that is not valid JSON, naming the file. They returned `undefined` and the defaults, and saved those over the file. Without a file they still return `undefined` and the defaults.
