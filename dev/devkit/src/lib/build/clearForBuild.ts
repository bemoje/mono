import type { BuildOutcome } from './BuildOutcome'
import type { BuildRecord } from './BuildRecord'
import type { Workspace } from '../../repo/workspaces/Workspace'
import type { WorkspaceLog } from '../WorkspaceLog'
import colors from 'ansi-colors'
import fs from 'fs-extra'
import { getRepoRootDirpath } from '../../repo/workspaces/getRepoRootDirpath'
import { removeWorkspaceBuild } from './removeWorkspaceBuild'
import { resolveRemovable } from '../../repo/files/resolveRemovable'
import { resolveWritable } from '../../repo/files/resolveWritable'

/**
 * Clears the way for a build, before it writes anything: the finished build of the version before goes now, not
 * when this one has passed, since a build that fails must not leave it there, where publish would take it for this
 * version and find it on npm already. Then the workspace's own dist directory is emptied.
 *
 * @returns The commit that held every input before the build wrote anything, to record with the finished build; or the
 * outcome of a build that failed, when one of the two cannot be cleared. Nothing is removed when the dist directory is a
 * link, or the workspace is behind one that leads out of the repo.
 */
export async function clearForBuild(
  workspace: Workspace,
  buildRecord: BuildRecord,
  log: WorkspaceLog
): Promise<{ commitBeforeBuild: string | undefined } | BuildOutcome> {
  const commitBeforeBuild = buildRecord.commitOfInputs()
  try {
    // tsup writes beside the config of the workspace too
    resolveWritable(getRepoRootDirpath(), workspace.path)
    const buildDirpath = resolveRemovable(
      workspace.absolute(workspace.path),
      workspace.absolute(workspace.buildDir)
    )
    await removeWorkspaceBuild(workspace)
    await fs.emptyDir(buildDirpath)
  } catch (error) {
    log.error(colors.red((error as Error).message))
    return { status: 'failed' }
  }
  return { commitBeforeBuild }
}
