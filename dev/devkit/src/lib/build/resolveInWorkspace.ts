import type { Workspace } from '../../repo/workspaces/Workspace'
import fs from 'fs-extra'
import { isOutsideFolder } from '../../repo/files/isOutsideFolder'
import upath from 'upath'

/**
 * The real path of a file of a workspace, for a build that publishes what it reads there, and what is wrong when that
 * path lies outside the workspace's folder, as behind a link: then the file is not to be read.
 *
 * @throws If the file is not there.
 */
export function resolveInWorkspace(
  workspace: Workspace,
  /** A path in the workspace's folder. */
  file: string
): { source: string; problem: string | undefined } {
  const folder = fs.realpathSync(workspace.absolute(workspace.path))
  // The path that is checked is the path that is to be read
  const source = fs.realpathSync(workspace.absolute(upath.joinSafe(workspace.path, file)))
  const problem = isOutsideFolder(upath.relative(folder, source))
    ? `${workspace.path}/${file} leads to ${source}, outside the workspace's folder: it is not published.`
    : undefined
  return { source, problem }
}
