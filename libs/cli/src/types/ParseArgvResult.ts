import type { Arguments } from './Arguments'
import type { Command } from '../Command'
import type { OptionActionHandler } from './OptionActionHandler'
import type { Options } from './Options'
import type { SubCommands } from './SubCommands'

/**
 * What `parseArgv` gives: the command that matched, its parsed arguments and options, and a function that runs its action.
 *
 * @see Command.prototype.parseArgv
 */
export type ParseArgvResult<
  A extends Arguments = Arguments,
  O extends Options = Options,
  Subs extends SubCommands = SubCommands,
  R = unknown,
> = {
  /** The command or subcommand instance */
  get cmd(): Command<A, O, Subs>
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
  optionAction?: { name: keyof O & string; action: OptionActionHandler<A, O, Subs> }

  /**
   * Calls the action handler with its expected args, and gives back what it returned (see `ActionResult`). Rejects
   * with a `CommandLineError` when there are `errors`, and with what the action or a middleware throws: it logs no
   * error and does not touch the exit code of the process (see `runCli`).
   */
  execute: () => Promise<R>
}
