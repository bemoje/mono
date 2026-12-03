import type { ArgumentUsage } from './ArgumentUsage'
import type { Command } from '../Command'
import type { OptionalArgumentUsage } from './OptionalArgumentUsage'
/* eslint-disable @typescript-eslint/no-explicit-any */
import type { OptionalVariadicArgumentUsage } from './OptionalVariadicArgumentUsage'

/** Helper type to infer allowed argument usage patterns based on the command's existing argument types */
type InferArgumentUsage<T extends Command<any, any, any>> =
  T extends Command<infer A, any>
    ? A extends string[]
      ? ArgumentUsage
      : A extends (string | (string | undefined))[]
        ? OptionalArgumentUsage | OptionalVariadicArgumentUsage
        : never
    : never

/** Helper type to infer allowed argument usage patterns based on the command's existing argument types */
export type AllowedArgumentUsage<T extends Command<any, any, any>, Usage extends ArgumentUsage> =
  Usage extends InferArgumentUsage<T> ? Usage : never
