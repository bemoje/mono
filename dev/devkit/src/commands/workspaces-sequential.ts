import type { DevkitCommands } from '../lib/DevkitCommands'
import type { RunContextOf } from '@bemoje/cli/RunContextOf'
import { runInWorkspaces } from '../lib/runInWorkspaces'

/** `workspaces-sequential <workspaces> <command> [...args]`: one workspace at a time. */
export async function workspacesSequentialAction({
  args: [selectors, command],
  logger,
}: RunContextOf<DevkitCommands['workspaces-sequential']>): Promise<void> {
  await runInWorkspaces(logger, { selectors, command, parallel: false })
}
