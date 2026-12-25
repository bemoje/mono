import type { DevkitCommands } from '../lib/DevkitCommands'
import type { RunContextOf } from '@bemoje/cli/RunContextOf'
import { runSelectedTests } from '../lib/test/runSelectedTests'

/** `dk vitest run`: runs selected test files. */
export async function vitestRunAction(
  ctx: RunContextOf<DevkitCommands['vitest']['commands']['run']>
): Promise<void> {
  await runSelectedTests(ctx.args.flat())
}
