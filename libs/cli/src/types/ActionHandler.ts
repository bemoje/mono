import type { Arguments } from './Arguments'
import type { Command } from '../Command'
import type { Logger } from '@bemoje/node/Logger'
import type { Options } from './Options'
import type { SubCommands } from './SubCommands'

/**
 * Action handler function type, which receives parsed arguments and options as well as metadata about the command execution context.
 * What it returns (`R`, or a promise of it) is what `execute()` of the parse result gives back.
 */
export type ActionHandler<A extends Arguments, O extends Options, Subs extends SubCommands, R = unknown> = (
  ...args: [
    ...A,
    O,
    {
      path: string[]
      name: string
      argv: string[]
      args: A
      opts: O
      errors?: string[]
      cmd: Command<A, O, Subs>
      logger: Logger
    },
  ]
) => Promise<R> | R
