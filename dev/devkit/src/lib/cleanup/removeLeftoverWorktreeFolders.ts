import type { FolderRemoval } from './FolderRemoval'
import { findLeftoverWorktreeFolders } from './findLeftoverWorktreeFolders'
import fs from 'fs-extra'
import repo from '../../../../../repo.config.ts'
import { resolveRemovable } from '../../repo/files/resolveRemovable'
import { runProgramSync } from '@bemoje/run/runProgramSync'
import upath from 'upath'
import { toError } from '@bemoje/fn/toError'

/**
 * Removes the folders that removed worktrees left behind: a worktree removed while files were in use leaves its folder,
 * with node_modules. `onRemoval` is given each folder as it is done with, with why when it cannot be removed: it is left
 * for the next run.
 */
export async function removeLeftoverWorktreeFolders(onRemoval: (removal: FolderRemoval) => void): Promise<void> {
  const main = findMainCheckout()
  const dir = upath.join(main, repo.root.worktrees)
  const folders = []
  for (const name of await fs.readdir(dir).catch(() => {
    return []
  })) {
    const path = upath.join(dir, name)
    if ((await fs.stat(path)).isDirectory()) {
      folders.push({ path, entryCount: (await fs.readdir(path)).length })
    }
  }
  const { stdout } = runProgramSync('git', ['worktree', 'list', '--porcelain'], { cwd: main })
  const leftovers = findLeftoverWorktreeFolders(folders, String(stdout))
  for (const path of leftovers) {
    onRemoval(await removeFolder(main, path))
  }
  if (leftovers.length) {
    runProgramSync('git', ['worktree', 'prune'], { cwd: main })
  }
}

// The main checkout of the repo: worktrees are made under it, whichever
// worktree this runs in
function findMainCheckout(): string {
  const { stdout } = runProgramSync('git', ['rev-parse', '--path-format=absolute', '--git-common-dir'])
  return upath.dirname(upath.toUnix(String(stdout).trim()))
}

async function removeFolder(main: string, path: string): Promise<FolderRemoval> {
  try {
    await fs.remove(resolveRemovable(main, path))
    return { path }
  } catch (error) {
    return { path, error: toError(error).message }
  }
}
