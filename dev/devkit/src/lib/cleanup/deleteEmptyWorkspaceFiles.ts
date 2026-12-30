import fs from 'fs-extra'
import { getEmptyWorkspaceFiles } from './getEmptyWorkspaceFiles'
import { getRepoRootDirpath } from '../../repo/workspaces/getRepoRootDirpath'
import { resolveRemovable } from '../../repo/files/resolveRemovable'

/** Deletes the empty files of the workspaces, and gives `onDeleted` each as it is deleted. */
export async function deleteEmptyWorkspaceFiles(onDeleted: (file: string) => void): Promise<void> {
  for (const file of getEmptyWorkspaceFiles()) {
    await fs.remove(resolveRemovable(getRepoRootDirpath(), file))
    onDeleted(file)
  }
}
