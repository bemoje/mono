import type { Arguments } from './Arguments'
import type { Command } from '../Command'
import type { Logger } from '@bemoje/node/Logger'
import type { Options } from './Options'
import type { SubCommands } from './SubCommands'

/**
 * What an action, an option hook and a middleware are given of the run they are part of: the command that matched,
 * what was parsed for it, and a logger.
 */
export type RunContext<
  A extends Arguments = Arguments,
  O extends Options = Options,
  Subs extends SubCommands = SubCommands,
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
  /** the validation errors. Only the built-in --debug and a hook that ends the run can be given any */
  errors?: string[]
  /** the command that matched */
  cmd: Command<A, O, Subs>
  /** a logger that prints the path and the name of the command in front of each line */
  logger: Logger
}
