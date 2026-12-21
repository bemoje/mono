import fs from 'fs-extra'
import { getEmptyWorkspaceFiles } from './getEmptyWorkspaceFiles'

/** Deletes the empty files of the workspaces (`getEmptyWorkspaceFiles`), and gives `onDeleted` each as it is deleted. */
export async function deleteEmptyWorkspaceFiles(onDeleted: (file: string) => void): Promise<void> {
  for (const file of getEmptyWorkspaceFiles()) {
    await fs.remove(file)
    onDeleted(file)
  }
}
