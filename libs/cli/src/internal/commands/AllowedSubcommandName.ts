import type { Arguments } from '../../types/Arguments'

/**
 * Allows the `Name` of a new subcommand only on a command without arguments. With both, nothing would tell whether an
 * item of argv is the name of a subcommand or an argument.
 */
export type AllowedSubcommandName<A extends Arguments, Name extends string> = A extends [] ? Name : never
