import { runKnip } from '../lib/tools/runKnip'

/** `dk knip`: finds unused files, exports and dependencies with knip. */
export async function knipAction(): Promise<void> {
  await runKnip()
}
