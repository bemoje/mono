import type { Command } from '../Command'

/** Gets the types of the arguments of a command. Use it to write the action of the command apart from the command. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type InferActionArgs<T extends Command<any, any, any, any>> =
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  T extends Command<infer A, any, any, any> ? A : never
