import type { DevkitCommands } from '../lib/DevkitCommands'
import type { RunContextOf } from '@bemoje/cli/RunContextOf'
import { runInWorkspaces } from '../lib/runInWorkspaces'

/** `workspaces-parallel <workspaces> <command> [...args]`: up to 10 workspaces at a time. */
export async function workspacesParallelAction({
  args: [selectors, command],
  logger,
}: RunContextOf<DevkitCommands['workspaces-parallel']>): Promise<void> {
  await runInWorkspaces(logger, { selectors, command, parallel: true })
}
