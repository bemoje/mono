---
'@bemoje/cli-config': major
---

`configCommand` is gone. The plugin `config({ filepath, history })` adds the command `config`, and gets the paths of the config file and of the copies.

`config restore <file>` takes the path of a file, or the name of a copy in the history.
