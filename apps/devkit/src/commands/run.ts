import type { DevkitCommands } from '../lib/DevkitCommands'
import type { RunContextOf } from '@bemoje/cli/RunContextOf'
import { runCommands } from '../lib/runCommands'

/** `dk run`: runs the command lines given, in order, in this process (`runCommands`). */
export async function runAction(ctx: RunContextOf<DevkitCommands['run']>): Promise<void> {
  const { cli } = await import('../cli')
  await runCommands(cli, ctx.args.flat(), { logger: ctx.logger, isDebug: Boolean(ctx.opts.debug) })
}
