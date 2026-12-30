import fs from 'fs-extra'
import upath from 'upath'

/** Whether the directory holds `.git`: a directory, or a file as in a worktree or a submodule. */
export function isGitRoot(dirpath: string): boolean {
  return fs.existsSync(upath.join(dirpath, '.git'))
}
