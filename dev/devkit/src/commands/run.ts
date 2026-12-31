import type { DevkitCommands } from '../lib/DevkitCommands'
import type { RunContextOf } from '@bemoje/cli/RunContextOf'
import { STEP_MARKS_VARIABLE } from '../lib/steps/stepMarks'
import { markingStepReport } from '../lib/steps/markingStepReport'
import { runCommands } from '../lib/runCommands'

/** `dk run`: runs the command lines given, in order, in this process. */
export async function runAction(ctx: RunContextOf<DevkitCommands['run']>): Promise<void> {
  const { cli } = await import('../cli')
  const report = takeGateReport()
  await runCommands(cli, ctx.args.flat(), {
    logger: ctx.logger,
    isDebug: Boolean(ctx.opts.debug),
    ...(report ? { report } : {}),
  })
}

// Taken out of the environment, so that what a step runs, tests among them,
// does not mark its own steps
function takeGateReport() {
  const isOfGate = process.env[STEP_MARKS_VARIABLE] !== undefined
  Reflect.deleteProperty(process.env, STEP_MARKS_VARIABLE)
  return isOfGate ? markingStepReport() : undefined
}
