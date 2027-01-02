---
'@bemoje/cli-config': major
---

An app gets its config from a plugin: `config({ filepath, history })`. Use it on the root, before you add a command. The config file has only `defaults` and `presets`, so a setting of the app is an option of a command. The file is created when something is saved to it.

New:

- With `defaults: true`, the config sets the default of any configurable option of any command, such as `{ "app search": { "ext": ["ts"] } }`. Each value is checked as if the user typed it. The help shows `from config`. The defaults come from a value source of `@bemoje/cli` with the name `config`.
- The section of a command can also set the options that the command inherits. The section nearest to the command wins, up to the section of the command that declares the option.
- A list that adds to its default is whole in the config. A list that is not set is written with the default of the app when a command runs, on `config reset`, and before `config edit` opens the file.
- `config defaults` prints the default that each option has now, without the environment variables.
- `config check` lists every mistake of the config with the commands that it stops. It writes nothing, and exits with 1 when there is a mistake.
- `cmd.plugins.config` offers the command `config`, the config file, and `errorFor(cmd)`, which tells why a command cannot run.
- The settings `store`, `upgrade` and `check` change how the file is read and written, turn the config of an earlier version into one of this version, and list more mistakes, each a `{ place, message }`. For `upgrade`, `cmd.plugins.config.withDefaultsOf` moves values to the defaults of a command.
- `defaultsKeyOf(cmd)` gives the key that a command has in the config.

A mistake in the config stops only the commands that it concerns, with an error that names it and ends with the command that lists every mistake. A mistake in the section of a command stops that command, and the commands below it that declare a configurable option. Any other mistake stops every command that declares a configurable option. The help, the version and the command `config` always run.

What loading changes, such as a config that is upgraded, is written when a command runs, and never for the help or the version. `isHelpOnly` says which other runs only print help.

The errors, the help and the schema of the config are worded anew, and saving a preset that a mistake in the presets of another command stops ends with `Every mistake: <app> config check`.
