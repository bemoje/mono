import repo from '../../../../../repo.config.ts'
import { findLinksInPath } from '../../repo/files/findLinksInPath'
import fs from 'fs-extra'
import { getRepoRootDirpath } from '../../repo/workspaces/getRepoRootDirpath'
import { getWorkspaces } from '../../repo/workspaces/getWorkspaces'
import { globSync } from 'glob'
import upath from 'upath'

/**
 * The empty files (0 bytes) in the directories of the workspaces, as paths from the repo root, sorted. What is installed
 * or built is left out: node_modules and dist. So is a directory that is a git repo of its own, and what a
 * link leads to.
 */
export function getEmptyWorkspaceFiles(): string[] {
  const root = getRepoRootDirpath()
  return getWorkspaces()
    .flatMap((workspace) => {
      return globSync(`${workspace.path}/**/*`, {
        cwd: root,
        dot: true,
        withFileTypes: true,
        stat: true,
        ignore: [`**/${repo.root.nodeModules}/**`, `**/${repo.workspace.build}/**`],
      })
    })
    .filter((entry) => {
      return entry.isFile() && entry.size === 0
    })
    .map((entry) => {
      return upath.relative(root, entry.fullpath())
    })
    .filter((file) => {
      return !isInNestedRepo(root, file) && !findLinksInPath(root, file).length
    })
    .sort()
}

function isInNestedRepo(root: string, file: string): boolean {
  const dirpath = upath.dirname(file)
  return dirpath !== '.' && (fs.existsSync(upath.join(root, dirpath, '.git')) || isInNestedRepo(root, dirpath))
}
