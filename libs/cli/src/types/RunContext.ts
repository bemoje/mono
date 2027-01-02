import type { Arguments } from './Arguments'
import type { Command } from '../Command'
import type { ConsoleLike } from './ConsoleLike'
import type { ICommand } from './ICommand'
import type { Options } from './Options'
import type { PluginApis } from './PluginApis'
import type { SubCommands } from './SubCommands'

/**
 * What an action, the action of an option and a middleware are given of the run they are part of: the command that
 * matched, what was parsed for it, and a logger. The context of any command is one of this type, so a function that
 * takes one takes the context of every command.
 */
export type RunContext<
  A extends Arguments = Arguments,
  O extends Options = Options,
  Subs extends SubCommands = SubCommands,
  P extends PluginApis = {},
> = {
  /** the names of the ancestors of the command, the root first */
  path: string[]
  /** the name of the command */
  name: string
  /** the words given, as they were written, without the names of the subcommands */
  argv: string[]
  /** the parsed arguments */
  args: A
  /** the parsed options */
  opts: O
  /** the validation errors. Only the action of an option can be given any */
  errors?: string[]
  /** the command that matched, as it is read, with its subcommands and plugins typed, and its help */
  cmd: Omit<ICommand, 'commands'> & { commands: Subs; plugins: P; renderHelp: Command['renderHelp'] }
  /** what the command logs with: the logger set on it or on the nearest ancestor that has one, or `console` */
  logger: ConsoleLike
}
