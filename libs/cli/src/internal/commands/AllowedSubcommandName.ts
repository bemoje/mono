import type { Arguments } from '../../types/Arguments'

/**
 * The name of a subcommand to add. None is allowed on a command with arguments: a word after its name could then be
 * a subcommand or an argument, and nothing tells which.
 */
export type AllowedSubcommandName<A extends Arguments, Name extends string> = A extends [] ? Name : never
