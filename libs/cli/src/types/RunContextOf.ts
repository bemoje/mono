import type { Command } from '../Command'
import type { RunContext } from './RunContext'

/** The context of a run of a command: its arguments, its options with those it inherits, and its subcommands. */
export type RunContextOf<C> = C extends Command<infer A, infer O, infer Subs> ? RunContext<A, O, Subs> : never
