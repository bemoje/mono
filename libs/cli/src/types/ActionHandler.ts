import type { Arguments } from './Arguments'
import type { Options } from './Options'
import type { PluginApis } from './PluginApis'
import type { RunContext } from './RunContext'
import type { SubCommands } from './SubCommands'

/**
 * Action handler function type, which receives parsed arguments and options as well as the context of the run.
 * What it returns, or what that resolves to, is what running the parse result gives back.
 */
export type ActionHandler<
  A extends Arguments,
  O extends Options,
  Subs extends SubCommands,
  P extends PluginApis,
> = (...args: [...A, O, RunContext<A, O, Subs, P>]) => unknown
