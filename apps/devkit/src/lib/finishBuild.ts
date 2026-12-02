import type { BuildOutcome } from './buildWorkspaces'
import type { BuildRecord } from '@bemoje/monorepo/createBuildRecord'
import type { Workspace } from '@bemoje/monorepo/Workspace'
import type { WorkspaceLog } from './workspaceLog'
import colors from 'ansi-colors'
import { moveWorkspaceBuild } from '@bemoje/monorepo/moveWorkspaceBuild'
import upath from 'upath'

/**
 * The last step of a build that passed every check, of a lib and of an app alike: moves it from the dist folder of the
 * workspace to .dist, and only then saves its build record, which is kept in .dist. A build that cannot be moved has
 * failed: it stays in the workspace, and leaves no record that it is current.
 *
 * @param commitBeforeBuild - What `buildRecord.commitOfInputs()` gave before the build wrote anything.
 */
export async function finishBuild(
  rootDirpath: string,
  workspace: Workspace,
  buildRecord: BuildRecord,
  commitBeforeBuild: string | undefined,
  log: WorkspaceLog
): Promise<BuildOutcome> {
  let finishedDir: string
  try {
    finishedDir = await moveWorkspaceBuild(rootDirpath, workspace)
  } catch (error) {
    log.error(colors.red((error as Error).message))
    return { status: 'failed' }
  }
  buildRecord.save(commitBeforeBuild)
  log.log(colors.green(`✓ Moved to ${upath.relative(rootDirpath, finishedDir)}`))
  return { status: 'built' }
}
