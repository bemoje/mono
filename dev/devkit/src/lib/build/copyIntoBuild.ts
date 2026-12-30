import type { Workspace } from '../../repo/workspaces/Workspace'
import { constants } from 'node:fs'
import fs from 'fs-extra'
import { isOutsideFolder } from '../../repo/files/isOutsideFolder'
import upath from 'upath'

/**
 * Copies files of a workspace's folder to the same paths in its build folder. A link is followed only to a file inside
 * the workspace's folder: what it points to is published. A file that the build has already written is not replaced.
 *
 * @param files - Paths in the workspace's folder, which stay in it (`Workspace.buildOptions`).
 * @returns What is wrong, or undefined when every file is copied.
 * @throws {Error} If a file is not there (rejects), or the build folder has a file at its path.
 */
export async function copyIntoBuild(workspace: Workspace, files: readonly string[]): Promise<string | undefined> {
  const folder = await fs.realpath(workspace.absolute(workspace.path))
  for (const file of files) {
    // The path that is checked is the path that is read
    const source = await fs.realpath(workspace.absolute(upath.joinSafe(workspace.path, file)))
    if (isOutsideFolder(upath.relative(folder, source))) {
      return `${workspace.path}/${file} is a link to ${source}, outside the workspace's folder: it is not published.`
    }
    const target = workspace.absolute(upath.joinSafe(workspace.buildDir, file))
    await fs.ensureDir(upath.dirname(target))
    await fs.copyFile(source, target, constants.COPYFILE_EXCL)
  }
  return undefined
}
