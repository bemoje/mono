import type { Arguments } from './Arguments'
import type { Options } from './Options'
import type { RunContext } from './RunContext'
import type { SubCommands } from './SubCommands'

/**
 * Action handler function type, which receives parsed arguments and options as well as the context of the run.
 * What it returns (`R`, or a promise of it) is what `execute()` of the parse result gives back.
 */
export type ActionHandler<A extends Arguments, O extends Options, Subs extends SubCommands, R = unknown> = (
  ...args: [...A, O, RunContext<A, O, Subs>]
) => Promise<R> | R
