---
'@bemoje/cli-config': major
---

`configCommand` is gone: the app says where its config and its history are to `new CliConfig({ filepath, history, settings? })`, where `settings` are those of the app's own,, and `cli.use(config.addOn)` adds the `config` command. `config.file` is the config file. `restore <file>` takes the path of a file or the name of a copy in the history.
