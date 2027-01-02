import type { Command } from '../Command'
import type { RunContext } from './RunContext'

/**
 * Gets the type of the `RunContext` of one command. Use it for a function that the action of the command calls with its
 * context.
 *
 * ```ts
 * function build(ctx: RunContextOf<typeof buildCommand>) {}
 * ```
 *
 * Its options include the options that the command inherits.
 */
export type RunContextOf<C> =
  C extends Command<infer A, infer O, infer Subs, infer P> ? RunContext<A, O, Subs, P> : never
