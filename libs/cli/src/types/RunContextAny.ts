import type { Arguments } from './Arguments'
import type { Options } from './Options'
import type { RunContext } from './RunContext'
import type { SubCommands } from './SubCommands'

export type RunContextAny<
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  A extends Arguments = any,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  O extends Options = any,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  Subs extends SubCommands = any,
> = RunContext<A, O, Subs>
