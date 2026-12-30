import type { Removal } from './Removal'
import { findLeftoverWorktreeDirectories } from './findLeftoverWorktreeDirectories'
import fs from 'fs-extra'
import repo from '../../../../../repo.config.ts'
import { resolveRemovable } from '../../repo/files/resolveRemovable'
import { runProgramSync } from '@bemoje/run/runProgramSync'
import upath from 'upath'
import { toError } from '@bemoje/fn/toError'
import { unlessGone } from './unlessGone'

/**
 * Removes the directories that removed worktrees left behind: a worktree removed while files were in use leaves its directory,
 * with node_modules. `onRemoval` is given each directory as it is done with, with why when it cannot be removed: it is left
 * for the next run.
 */
export async function removeLeftoverWorktreeDirectories(onRemoval: (removal: Removal) => void): Promise<void> {
  const main = findMainCheckout()
  const dir = upath.join(main, repo.root.worktrees)
  const directories = await readDirectories(dir)
  const { stdout } = runProgramSync('git', ['worktree', 'list', '--porcelain'], { cwd: main })
  const leftovers = findLeftoverWorktreeDirectories(directories, String(stdout))
  for (const path of leftovers) {
    onRemoval(await removeDirectory(main, path))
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

// The directories in `dir`, each with the number of its entries. What is gone
// since it was listed is not among them.
async function readDirectories(dir: string): Promise<{ path: string; entryCount: number }[]> {
  const directories = []
  for (const name of (await unlessGone(fs.readdir(dir))) ?? []) {
    const path = upath.join(dir, name)
    const entries = (await unlessGone(fs.stat(path)))?.isDirectory() && (await unlessGone(fs.readdir(path)))
    if (entries) {
      directories.push({ path, entryCount: entries.length })
    }
  }
  return directories
}

async function removeDirectory(main: string, path: string): Promise<Removal> {
  try {
    await fs.remove(resolveRemovable(main, path))
    return { path }
  } catch (error) {
    return { path, error: toError(error).message }
  }
}
