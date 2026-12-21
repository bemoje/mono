import type { FolderRemoval } from './types/FolderRemoval'
import { findLeftoverWorktreeFolders } from './findLeftoverWorktreeFolders'
import fs from 'fs-extra'
import { runProgramSync } from '@bemoje/run/runProgramSync'
import upath from 'upath'

/**
 * Removes the folders that removed worktrees left behind (`findLeftoverWorktreeFolders`): a worktree removed while
 * files were in use leaves its folder, with node_modules. A folder that cannot be removed is left for the next run, with
 * why.
 */
export async function removeLeftoverWorktreeFolders(): Promise<FolderRemoval[]> {
  const main = findMainCheckout()
  const dir = upath.join(main, '.claude/worktrees')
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
  const removals: FolderRemoval[] = []
  for (const path of leftovers) {
    removals.push(await removeFolder(path))
  }
  if (leftovers.length) {
    runProgramSync('git', ['worktree', 'prune'], { cwd: main })
  }
  return removals
}

/** The main checkout of the repo: worktrees are made under it, whichever worktree this runs in. */
function findMainCheckout(): string {
  const { stdout } = runProgramSync('git', ['rev-parse', '--path-format=absolute', '--git-common-dir'])
  return upath.dirname(upath.toUnix(String(stdout).trim()))
}

async function removeFolder(path: string): Promise<FolderRemoval> {
  try {
    await fs.remove(path)
    return { path }
  } catch (error) {
    return { path, error: error instanceof Error ? error.message : String(error) }
  }
}
