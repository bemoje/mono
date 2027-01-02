import type { Arguments } from './Arguments'
import type { Command } from '../Command'
import type { OptionActionHandler } from './OptionActionHandler'
import type { Options } from './Options'
import type { PluginApis } from './PluginApis'
import type { SubCommands } from './SubCommands'
import type { CommandLineError } from '../CommandLineError'
import type { runCli } from '../runCli'

/**
 * A parsed command line: the command that it is for, the values, the errors, and a function that runs the command.
 * Nothing has run yet.
 *
 * ```ts
 * const result = cli.parseArgv(['build', '--watch'])
 * if (!result.errors) await result.execute()
 * ```
 */
export type ParseArgvResult<
  A extends Arguments = Arguments,
  O extends Options = Options,
  Subs extends SubCommands = SubCommands,
  P extends PluginApis = {},
> = {
  /**
   * The command that the command line is for: the subcommand that it names, or else the default subcommand, or else the
   * command that parsed it.
   */
  get cmd(): Command<A, O, Subs, P>
  /** The names of the commands above `cmd`, the root first. It is empty when `cmd` is the root. */
  path: string[]
  /** The name of `cmd`. */
  name: string
  /**
   * What was typed for `cmd`, without the names of the subcommands.
   *
   * It can have a `--` that the user did not type. It is put where the options end, for a command that treats an unknown
   * option as an argument, or everything after its first argument.
   */
  argv: string[]
  /**
   * The values of the arguments, in the order they were declared. With `errors`, a value may be missing or not allowed.
   */
  args: A
  /**
   * The values of the options, by name in camel case: typed, from a value source, or the default. With `errors`, a
   * value may be missing or not allowed.
   */
  opts: O
  /** One message for each error of the command line. It is undefined when the command line is valid. */
  errors?: string[]
  /** The typed option whose action runs in place of the action of `cmd`, such as `--help`. */
  optionAction?: { name: keyof O & string; action: OptionActionHandler<A, O, Subs, P> }

  /**
   * Runs the action of `cmd` inside its middleware, and resolves to what the action returned.
   *
   * A typed option with an action, such as `--help`, runs that action alone. A command without an action prints its
   * help. Nothing is logged for an error, and the exit code of the process stays as it is: {@link runCli} takes care of
   * both.
   *
   * @throws {@link CommandLineError} when the command line has errors, and else what the action or a middleware throws.
   */
  execute: () => Promise<unknown>
}
