import type { Arguments } from './Arguments'
import type { Options } from './Options'
import type { RunContext } from './RunContext'
import type { SubCommands } from './SubCommands'

/**
 * Action handler function type for option hooks, which receives the context of the run. Can also throw to indicate an
 * error. What a hook that ends the run returns (or resolves to) is what `execute()` of the parse result gives back;
 * what another hook returns is ignored.
 */
export type HookActionHandler<
  A extends Arguments = Arguments,
  O extends Options = Options,
  Subs extends SubCommands = SubCommands,
> = (data: RunContext<A, O, Subs>) => unknown | Promise<unknown>
