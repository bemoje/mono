import type { Command } from '../Command'

/** Infer the argument type of the action of a command. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type InferActionArgs<T extends Command<any, any, any>> = T extends Command<infer A> ? A : never
