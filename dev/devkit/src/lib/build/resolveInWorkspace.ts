import type { Workspace } from '../../repo/workspaces/Workspace'
import fs from 'fs-extra'
import { isOutsideDirectory } from '../../repo/files/isOutsideDirectory'
import upath from 'upath'

/**
 * The real path of a file of a workspace, for a build that publishes what it reads there, and what is wrong when that
 * path lies outside the workspace's directory, as behind a link: then the file is not to be read.
 *
 * @throws If the file is not there.
 */
export function resolveInWorkspace(
  workspace: Workspace,
  /** A path in the workspace's directory. */
  file: string
): { source: string; problem: string | undefined } {
  const directory = fs.realpathSync(workspace.absolute(workspace.path))
  // The path that is checked is the path that is to be read
  const source = fs.realpathSync(workspace.absolute(upath.joinSafe(workspace.path, file)))
  const problem = isOutsideDirectory(upath.relative(directory, source))
    ? `${workspace.path}/${file} leads to ${source}, outside the workspace's directory: it is not published.`
    : undefined
  return { source, problem }
}
