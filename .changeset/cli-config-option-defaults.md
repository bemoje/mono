---
'@bemoje/cli-config': major
---

What an app gets is the add-ons of `CliConfig`. With `defaults: true` the setting `defaults` sets the default of any configurable option of any command, as `{ "app search": { "ext": ["ts"] } }`, checked as if it were typed, and `config defaults` prints those that hold now. `store` and `upgrade` wrap how the file is kept and move a config of an earlier shape. With a config that is not valid, the help, the version, the `config` commands and those that take `worksWithoutConfig` work, and every other command fails with its error. The `--yes` of the `config` commands takes no default from the config. `defaultsKeyOf` names a command as `defaults` does.
