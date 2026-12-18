import type { ICommand } from './ICommand'

/** The subcommands of a command, by their names: any command is one, whatever its typed arguments and options */
export type SubCommands = { [name: string]: ICommand }
