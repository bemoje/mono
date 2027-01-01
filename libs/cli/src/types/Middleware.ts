import type { Arguments } from './Arguments'
import type { Options } from './Options'
import type { Plugins } from './Plugins'
import type { RunContext } from './RunContext'
import type { SubCommands } from './SubCommands'

/**
 * A function around the action of a command and of every command below it; not around the action of an option, as
 * that of `--help`. `next()` runs what is inside and resolves to what the action returned; a middleware that does not
 * call it ends the run. What the middleware returns is awaited and otherwise ignored.
 */
export type Middleware<O extends Options = Options, P extends Plugins = {}> = (
  ctx: RunContext<Arguments, O, SubCommands, P>,
  next: () => Promise<unknown>
) => unknown
