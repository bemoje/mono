import { NODE_MODULES } from './internal/NODE_MODULES'
import { WorkspaceFolder } from './WorkspaceFolder'
import { getRepoRootDirpath } from './getRepoRootDirpath'
import { getWorkspaces } from './getWorkspaces'
import { globSync } from 'glob'
import upath from 'upath'

/**
 * The empty files (0 bytes) in the folders of the workspaces, as paths from the repo root, sorted. What is installed
 * or built is left out: node_modules and dist.
 *
 * @param root - The repo root. Defaults to the root of the repo that contains the current working directory.
 */
export function getEmptyWorkspaceFiles(root: string = getRepoRootDirpath()): string[] {
  return getWorkspaces(root)
    .flatMap((workspace) => {
      return globSync(`${workspace.path}/**/*`, {
        cwd: root,
        dot: true,
        withFileTypes: true,
        stat: true,
        ignore: [`**/${NODE_MODULES}**`, `**/${WorkspaceFolder.build}/**`],
      })
    })
    .filter((entry) => {
      return entry.isFile() && entry.size === 0
    })
    .map((entry) => {
      return upath.relative(root, entry.fullpath())
    })
    .sort()
}
