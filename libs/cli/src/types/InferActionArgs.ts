import type { Command } from '../Command'

/** Infer the argument type of the action of a command. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type InferActionArgs<T extends Command<any, any, any, any>> =
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  T extends Command<infer A, any, any, any> ? A : never
