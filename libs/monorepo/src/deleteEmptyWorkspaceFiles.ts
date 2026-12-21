import fs from 'fs-extra'
import { getEmptyWorkspaceFiles } from './getEmptyWorkspaceFiles'

/** Deletes the empty files of the workspaces (`getEmptyWorkspaceFiles`), and returns them. */
export async function deleteEmptyWorkspaceFiles(): Promise<string[]> {
  const files = getEmptyWorkspaceFiles()
  for (const file of files) {
    await fs.remove(file)
  }
  return files
}
