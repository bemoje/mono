import type { Command } from '../Command'

/** Infer the options type of the action of a command. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type InferActionOptions<T extends Command<any, any, any>> = T extends Command<any, infer O, any> ? O : never
