import type { ICommand } from './ICommand'

/** The subcommands of a command, by name. Any command fits, whatever the types of its arguments and options. */
export type SubCommands = { [name: string]: ICommand }
