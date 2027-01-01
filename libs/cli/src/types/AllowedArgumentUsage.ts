import type { ArgumentUsage } from './ArgumentUsage'
import type { Command } from '../Command'
import type { HasSubcommands } from '../internal/commands/HasSubcommands'
import type { OptionalArgumentUsage } from './OptionalArgumentUsage'
import type { OptionalVariadicArgumentUsage } from './OptionalVariadicArgumentUsage'

// the usages an argument may have after those the command has: only an
// optional one after an optional one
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
 * Helper type to infer allowed argument usage patterns based on the command's existing argument types. None on a
 * command with subcommands: a word after its name could then be either.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type AllowedArgumentUsage<T extends Command<any, any, any, any>, Usage extends ArgumentUsage> =
  HasSubcommands<T['commands']> extends true ? never : Usage extends InferArgumentUsage<T> ? Usage : never
