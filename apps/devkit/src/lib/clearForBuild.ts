import type { BuildOutcome } from '@bemoje/monorepo/BuildOutcome'
import type { BuildRecord } from '@bemoje/monorepo/BuildRecord'
import type { Workspace } from '@bemoje/monorepo/Workspace'
import type { WorkspaceLog } from './WorkspaceLog'
import colors from 'ansi-colors'
import fs from 'fs-extra'
import { removeWorkspaceBuild } from '@bemoje/monorepo/removeWorkspaceBuild'

/**
 * Clears the way for a build, before it writes anything: the build of the version before goes from .dist now, not when
 * this one has passed, since a build that fails must not leave it there, where publish would take it for this version
 * and find it on npm already. Then the workspace's own dist folder (`Workspace.buildDir`) is emptied.
 *
 * @returns What `buildRecord.commitOfInputs()` gave before the build wrote anything, for `finishBuild`; or the outcome
 * of a build that failed, when the build in .dist cannot be removed.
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
