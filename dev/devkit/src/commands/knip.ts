import { runKnip } from '../lib/tools/runKnip'

/** Finds unused files, exports and dependencies with knip. */
export async function knipAction(): Promise<void> {
  await runKnip()
}
