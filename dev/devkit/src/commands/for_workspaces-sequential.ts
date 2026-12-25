import type { DevkitCommands } from '../lib/DevkitCommands'
import type { RunContextOf } from '@bemoje/cli/RunContextOf'
import { runInWorkspaces } from '../lib/runInWorkspaces'

/** `for workspaces-sequential <workspaces> <command> [...args]`: one workspace at a time (`runInWorkspaces`). */
export async function forWorkspacesSequentialAction({
  args: [selectors, command],
  logger,
}: RunContextOf<DevkitCommands['for']['commands']['workspaces-sequential']>): Promise<void> {
  await runInWorkspaces(logger, { selectors, command, parallel: false })
}
