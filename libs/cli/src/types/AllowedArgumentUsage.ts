/* eslint-disable @typescript-eslint/no-explicit-any */
import type { ArgumentUsage } from './ArgumentUsage'
import type { Command } from '../Command'
import type { OptionalArgumentUsage } from './OptionalArgumentUsage'
import type { OptionalVariadicArgumentUsage } from './OptionalVariadicArgumentUsage'

/** The usages an argument may have after the arguments the command has: only an optional one after an optional one */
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
