import type { DevkitCommands } from '../lib/DevkitCommands'
import type { RunContextOf } from '@bemoje/cli/RunContextOf'
import { runInWorkspaces } from '../lib/runInWorkspaces'

/** `for workspaces-parallel <workspaces> <command> [...args]`: up to 10 workspaces at a time (`runInWorkspaces`). */
export async function forWorkspacesParallelAction({
  args: [selectors, command],
  logger,
}: RunContextOf<DevkitCommands['for']['commands']['workspaces-parallel']>): Promise<void> {
  await runInWorkspaces(logger, { selectors, command, parallel: true })
}
