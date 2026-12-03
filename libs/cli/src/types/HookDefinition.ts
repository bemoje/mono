import type { Arguments } from './Arguments'
import type { HookActionHandler } from './HookActionHandler'
import type { HookPredicate } from './HookPredicate'
import type { Options } from './Options'
import type { SubCommands } from './SubCommands'

/** Hook definition type, which includes the option name that triggers the hook, a predicate function to determine when the hook should run, and an action handler to execute when triggered. */
export type HookDefinition<
  A extends Arguments = Arguments,
  O extends Options = Options,
  Subs extends SubCommands = SubCommands,
> = { name: keyof O; predicate: HookPredicate<A, O, Subs>; action: HookActionHandler<A, O, Subs> }
