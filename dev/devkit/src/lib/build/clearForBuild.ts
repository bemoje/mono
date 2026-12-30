import type { BuildOutcome } from './BuildOutcome'
import type { BuildRecord } from './BuildRecord'
import type { Workspace } from '../../repo/workspaces/Workspace'
import type { WorkspaceLog } from '../WorkspaceLog'
import colors from 'ansi-colors'
import fs from 'fs-extra'
import { removeWorkspaceBuild } from './removeWorkspaceBuild'

/**
 * Clears the way for a build, before it writes anything: the finished build of the version before goes now, not
 * when this one has passed, since a build that fails must not leave it there, where publish would take it for this
 * version and find it on npm already. Then the workspace's own dist folder is emptied.
 *
 * @returns The commit that held every input before the build wrote anything, to record with the finished build; or the
 * outcome of a build that failed, when the finished build of the version before cannot be removed.
 */
export async function clearForBuild(
  workspace: Workspace,
  buildRecord: BuildRecord,
  log: WorkspaceLog
): Promise<{ commitBeforeBuild: string | undefined } | BuildOutcome> {
  const commitBeforeBuild = buildRecord.commitOfInputs()
  try {
    await removeWorkspaceBuild(workspace)
  } catch (error) {
    log.error(colors.red((error as Error).message))
    return { status: 'failed' }
  }
  await fs.emptyDir(workspace.absolute(workspace.buildDir))
  return { commitBeforeBuild }
}
