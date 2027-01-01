import type { Command } from '../Command'

/** Infer the options type of the action of a command. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type InferActionOptions<T extends Command<any, any, any, any>> =
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  T extends Command<any, infer O, any, any> ? O : never
