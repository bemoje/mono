import type { Arguments } from './Arguments'
import type { Options } from './Options'
import type { PluginApis } from './PluginApis'
import type { RunContext } from './RunContext'
import type { SubCommands } from './SubCommands'
import type { ParseArgvResult } from './ParseArgvResult'

/**
 * The function that an option runs in place of the action of the command, as `--help` does. It gets the `RunContext`,
 * which holds the errors when the command line has any.
 *
 * What it returns, or what its promise resolves to, is what the {@link ParseArgvResult} gives back when it is executed.
 */
export type OptionActionHandler<
  A extends Arguments = Arguments,
  O extends Options = Options,
  Subs extends SubCommands = SubCommands,
  P extends PluginApis = {},
> = (ctx: RunContext<A, O, Subs, P>) => unknown
