import type { ArgumentUsage } from './ArgumentUsage'
import type { Command } from '../../Command'
import type { HasSubcommands } from './HasSubcommands'
import type { OptionalArgumentUsage } from './OptionalArgumentUsage'
import type { OptionalVariadicArgumentUsage } from './OptionalVariadicArgumentUsage'

// after an optional argument only an optional one can come, and after a list
// none
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type InferArgumentUsage<T extends Command<any, any, any, any>> =
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  T extends Command<infer A, any, any, any>
    ? A extends string[]
      ? ArgumentUsage
      : A extends (string | (string | undefined))[]
        ? OptionalArgumentUsage | OptionalVariadicArgumentUsage
        : never
    : never

/**
 * Allows the `Usage` of a new argument only where the argument can come after the arguments that the command has.
 *
 * No argument can be added to a command with subcommands: nothing would tell whether an item of argv is the name of a
 * subcommand or an argument.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type AllowedArgumentUsage<T extends Command<any, any, any, any>, Usage extends ArgumentUsage> =
  HasSubcommands<T['commands']> extends true ? never : Usage extends InferArgumentUsage<T> ? Usage : never
