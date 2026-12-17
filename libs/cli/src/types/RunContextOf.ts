import type { Command } from '../Command'
import type { RunContext } from './RunContext'

/** The context of a run of a command: its arguments, its options with those it inherits, and its subcommands. */
export type RunContextOf<C> =
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  C extends Command<infer A, infer O, infer Subs, any> ? RunContext<A, O, Subs> : never
