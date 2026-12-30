# @bemoje/cli-config

The config command of a CLI: edit the config file, see where it is, list its history, restore a copy and reset it.

[![TypeScript](https://img.shields.io/badge/TypeScript-6-blue)](https://www.typescriptlang.org/) [![Module](https://img.shields.io/badge/Module-ESM-yellow)](https://nodejs.org/api/esm.html)

## Exports

<!-- EXPORTS_START generated, overwritten -->

- [**configCommand**](./src/configCommand.ts): Makes the config command of a CLI, for a config file that keeps a history: its subcommands open the file in a text editor, print where it is, list the copies of earlier configs, replace it with one of them or another file, and reset it to the defaults. Add it to the CLI as a command made elsewhere, with subcommands of the app's own when it has any. It then inherits the options and the logger of the CLI.

<!-- EXPORTS_END -->
