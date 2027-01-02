import type { Arguments } from './Arguments'
import type { Options } from './Options'
import type { PluginApis } from './PluginApis'
import type { RunContext } from './RunContext'
import type { SubCommands } from './SubCommands'
import type { ParseArgvResult } from './ParseArgvResult'

/**
 * The function that a command runs. It gets the arguments in the order they were declared, then the options, then the
 * `RunContext`.
 *
 * ```ts
 * const greet = (name, opts, ctx) => ctx.logger.log(opts.loud ? name.toUpperCase() : name)
 * ```
 *
 * What it returns, or what its promise resolves to, is what the {@link ParseArgvResult} gives back when it is executed.
 */
export type ActionHandler<
  A extends Arguments,
  O extends Options,
  Subs extends SubCommands,
  P extends PluginApis,
> = (...args: [...A, O, RunContext<A, O, Subs, P>]) => unknown
