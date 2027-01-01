import type { Command } from '../Command'
import type { RunContext } from './RunContext'

/** The context of a run of a command: its arguments, its options with those it inherits, its subcommands and plugins. */
export type RunContextOf<C> =
  C extends Command<infer A, infer O, infer Subs, infer P> ? RunContext<A, O, Subs, P> : never
