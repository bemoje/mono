import type { Arguments } from './Arguments'
import type { Options } from './Options'
import type { RunContext } from './RunContext'
import type { SubCommands } from './SubCommands'

/**
 * The action of an option, which runs in place of the action of the command when the option is given, as `--help`
 * does. What it returns (or resolves to) is what `execute()` of the parse result gives back.
 */
export type OptionActionHandler<
  A extends Arguments = Arguments,
  O extends Options = Options,
  Subs extends SubCommands = SubCommands,
> = (ctx: RunContext<A, O, Subs>) => unknown
