---
'@bemoje/cli-config': major
---

An app takes its config by add-ons it passes to `use`: `config({ filepath, history })` on the root. With `defaults: true` the setting `defaults` sets the default of any configurable option of any command, as `{ "app search": { "ext": ["ts"] } }`, checked as if it were typed, and `config defaults` prints those that hold now. An app has no settings of its own in the file, which holds `defaults` and `presets`, and is made when something is saved to it. `store`, `upgrade` and `check` wrap how the file is kept, move a config of an earlier shape, by `withDefaultsOf` to the defaults of options, and say what else is wrong with a config. With a config that is not valid, the help, the version, the `config` commands and those that take `worksWithoutConfig` work, and every other command fails with its error. `defaultsKeyOf` names a command as `defaults` does.
