import type { Arguments } from './Arguments'
import type { Command } from '../Command'
import type { ConsoleLike } from './ConsoleLike'
import type { ICommand } from './ICommand'
import type { Options } from './Options'
import type { PluginApis } from './PluginApis'
import type { SubCommands } from './SubCommands'

/**
 * What an action gets to know about its run: the command, the values of its arguments and options, and a logger. A
 * middleware and the action of an option get it too.
 *
 * Without type parameters it is the context of any command, so a function that takes a `RunContext` can be called from
 * every action.
 */
export type RunContext<
  A extends Arguments = Arguments,
  O extends Options = Options,
  Subs extends SubCommands = SubCommands,
  P extends PluginApis = {},
> = {
  /** The names of the commands above the command that runs, the root first. */
  path: string[]
  /** The name of the command that runs. */
  name: string
  /** What was typed for the command, without the names of the subcommands. */
  argv: string[]
  /** The values of the arguments, in the order they were declared. */
  args: A
  /** The values of the options, by name in camel case. */
  opts: O
  /**
   * One message for each error of the command line. Only the action of an option can get any, because nothing else runs
   * when there are errors.
   */
  errors?: string[]
  /** The command that runs, with its subcommands and its plugins. It can render its help. */
  cmd: Omit<ICommand, 'commands'> & { commands: Subs; plugins: P; renderHelp: Command['renderHelp'] }
  /**
   * What the command logs with: the logger that was set on it or on the nearest command above it, or else `console`.
   */
  logger: ConsoleLike
}
