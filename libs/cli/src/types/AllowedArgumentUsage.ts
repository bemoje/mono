/* eslint-disable @typescript-eslint/no-explicit-any */
import type { ArgumentUsage } from './ArgumentUsage'
import type { Command } from '../Command'
import type { HasSubcommands } from '../lib/internal/HasSubcommands'
import type { OptionalArgumentUsage } from './OptionalArgumentUsage'
import type { OptionalVariadicArgumentUsage } from './OptionalVariadicArgumentUsage'

/** The usages an argument may have after the arguments the command has: only an optional one after an optional one */
type InferArgumentUsage<T extends Command<any, any, any>> =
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
export type AllowedArgumentUsage<T extends Command<any, any, any>, Usage extends ArgumentUsage> =
  HasSubcommands<T['commands']> extends true ? never : Usage extends InferArgumentUsage<T> ? Usage : never
