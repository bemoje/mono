---
'@bemoje/cli-config': major
---

`configCommand` is gone: the app says where its config and its history are to `config({ filepath, history })`, which adds the `config` command. `restore <file>` takes the path of a file or the name of a copy in the history.
