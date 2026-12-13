# @bemoje/cli-config

The config command of a CLI: edit the config file, see where it is, list its history, restore a copy and reset it.

[![TypeScript](https://img.shields.io/badge/TypeScript-5-blue)](https://www.typescriptlang.org/) [![Module](https://img.shields.io/badge/Module-ESM-yellow)](https://nodejs.org/api/esm.html)

## Exports

<!-- EXPORTS_START generated, overwritten -->

- [**configCommand**](./src/configCommand.ts): Makes the command `config` of a CLI, for a config file that keeps a history: `edit` opens it in a text editor, `path` prints where it is, `history` lists the copies of earlier configs, `restore` replaces it with one of them or another file, and `reset` with the defaults. Add it to the CLI as a command made elsewhere, with subcommands of the app's own when it has any. It then inherits the options and the logger of the CLI.

<!-- EXPORTS_END -->
