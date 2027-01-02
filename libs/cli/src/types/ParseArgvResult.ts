import type { Arguments } from './Arguments'
import type { Command } from '../Command'
import type { OptionActionHandler } from './OptionActionHandler'
import type { Options } from './Options'
import type { PluginApis } from './PluginApis'
import type { SubCommands } from './SubCommands'

/**
 * What parsing a command line gives: the command that matched, its parsed arguments and options, and a function that
 * runs its action.
 */
export type ParseArgvResult<
  A extends Arguments = Arguments,
  O extends Options = Options,
  Subs extends SubCommands = SubCommands,
  P extends PluginApis = {},
> = {
  /** The command or subcommand instance */
  get cmd(): Command<A, O, Subs, P>
  /** The part of argv that makes out a subcommand path, or empty array when root command */
  path: string[]
  /** The name of the command */
  name: string
  /** Original argv array passed in or from process.argv, excluding subcommand path */
  argv: string[]
  /** Parsed arguments */
  args: A
  /** Parsed options */
  opts: O
  /** Error messages if parsing failed, otherwise undefined */
  errors?: string[]
  /** The option given whose action runs in place of the action of the command (`--help`), if any */
  optionAction?: { name: keyof O & string; action: OptionActionHandler<A, O, Subs, P> }

  /**
   * Calls the action handler with its expected args, and gives back what it returned. Rejects with a command line
   * error when the command line is not valid, and with what the action or a middleware throws: it logs no error and
   * does not touch the exit code of the process.
   */
  execute: () => Promise<unknown>
}
