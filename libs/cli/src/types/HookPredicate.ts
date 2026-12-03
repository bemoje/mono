import type { Arguments } from './Arguments'
import type { Command } from '../Command'
import type { Options } from './Options'
import type { SubCommands } from './SubCommands'

/** Predicate function type for hooks, which receives the same metadata as action handlers and returns a boolean indicating whether the hook's action should be executed. */
export type HookPredicate<
  A extends Arguments = Arguments,
  O extends Options = Options,
  Subs extends SubCommands = SubCommands,
> = (data: {
  path: string[]
  name: string
  argv: string[]
  args: A
  opts: O
  errors?: string[]
  cmd: Command<A, O, Subs>
}) => boolean
