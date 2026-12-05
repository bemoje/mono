import type { Arguments } from './Arguments'
import type { HookActionHandler } from './HookActionHandler'
import type { Options } from './Options'
import type { SubCommands } from './SubCommands'

/** An option hook: the name of the option that runs it when it is given, its action, and whether it ends the run. */
export type HookDefinition<
  A extends Arguments = Arguments,
  O extends Options = Options,
  Subs extends SubCommands = SubCommands,
> = { name: keyof O; action: HookActionHandler<A, O, Subs>; ends: boolean }
