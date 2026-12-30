import type { Workspace } from '../../repo/workspaces/Workspace'
import { constants } from 'node:fs'
import fs from 'fs-extra'
import { resolveInWorkspace } from './resolveInWorkspace'
import { resolveWritable } from '../../repo/files/resolveWritable'
import upath from 'upath'

/**
 * Copies files of a workspace's directory to the same paths in its build directory. A link is followed only to a file inside
 * the workspace's directory: what it points to is published. A file that the build has already written is not replaced.
 *
 * @returns What is wrong, or undefined when every file is copied.
 * @throws If a file is not there (rejects), or the build directory has a file at its path.
 */
export async function copyIntoBuild(
  workspace: Workspace,
  /** Paths in the workspace's directory, which stay in it. */
  files: readonly string[]
): Promise<string | undefined> {
  const wsDirpath = workspace.absolute(workspace.path)
  for (const file of files) {
    const { source, problem } = resolveInWorkspace(workspace, file)
    if (problem) {
      return problem
    }
    const target = resolveWritable(wsDirpath, workspace.absolute(upath.joinSafe(workspace.buildDir, file)))
    await fs.ensureDir(resolveWritable(wsDirpath, upath.dirname(target)))
    await fs.copyFile(source, target, constants.COPYFILE_EXCL)
  }
  return undefined
}
