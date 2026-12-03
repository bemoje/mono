import type { Arguments } from './Arguments'
import type { Command } from '../Command'
import type { Logger } from '@bemoje/node/Logger'
import type { Options } from './Options'
import type { SubCommands } from './SubCommands'

/** Action handler function type for hooks, which receives the same metadata as action handlers and is executed when its predicate returns true. Can also throw to indicate an error. */
export type HookActionHandler<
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
  logger: Logger
}) => Promise<void> | void | never
