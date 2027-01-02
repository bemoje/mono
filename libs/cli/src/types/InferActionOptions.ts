import type { Command } from '../Command'

/** Gets the types of the options of a command. Use it to write the action of the command apart from the command. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type InferActionOptions<T extends Command<any, any, any, any>> =
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  T extends Command<any, infer O, any, any> ? O : never
