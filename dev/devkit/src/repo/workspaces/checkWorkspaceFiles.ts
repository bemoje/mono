import { getRepoRootDirpath } from './getRepoRootDirpath'
import { getWorkspaceDirpaths } from './getWorkspaceDirpaths'
import { resolveWritable } from '../files/resolveWritable'
import upath from 'upath'

/**
 * Checks the files that a tool is about to write in the repo root and in every workspace.
 *
 * @throws If one is a link, or behind one, that leads out of the repo or to nothing.
 */
export function checkWorkspaceFiles(
  /** From the directory of each. */
  files: readonly string[]
): void {
  const root = getRepoRootDirpath()
  for (const dirpath of ['', ...getWorkspaceDirpaths()]) {
    for (const file of files) {
      resolveWritable(root, upath.join(dirpath, file))
    }
  }
}
