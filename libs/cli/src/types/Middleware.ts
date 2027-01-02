import type { Arguments } from './Arguments'
import type { Options } from './Options'
import type { PluginApis } from './PluginApis'
import type { RunContext } from './RunContext'
import type { SubCommands } from './SubCommands'

/**
 * Code that runs around the action of a command, such as timing, or setup and cleanup.
 *
 * ```ts
 * const timed: Middleware = async (ctx, next) => {
 *   const start = Date.now()
 *   await next()
 *   ctx.logger.info(`${Date.now() - start} ms`)
 * }
 * ```
 *
 * `next()` runs the rest: the middleware inside this one, then the action. It resolves to what the action returned. To
 * stop the command from running, do not call it. Calling it twice is an error.
 *
 * What the middleware itself returns is awaited and then ignored.
 */
export type Middleware<O extends Options = Options, P extends PluginApis = {}> = (
  ctx: RunContext<Arguments, O, SubCommands, P>,
  next: () => Promise<unknown>
) => unknown
