import type { Removal } from './Removal'
import fs from 'fs-extra'
import { getRepoRootDirpath } from '../../repo/workspaces/getRepoRootDirpath'
import { isNotFound } from './isNotFound'
import repo from '../../../../../repo.config.ts'
import { resolveRemovable } from '../../repo/files/resolveRemovable'
import { toError } from '@bemoje/fn/toError'
import { unlessGone } from './unlessGone'
import upath from 'upath'

const GATE_LOG_NAME = /^gate.*\.log$/
// A younger log may be that of a gate that still runs, which would go on
// writing to a deleted file
const KEPT_FOR_MS = 60 * 60 * 1000

/**
 * Removes the gate logs of closed works and tasks that were last written over an hour ago, then their directories that are
 * empty. `onRemoval` is given each as it is done with, with why when it cannot be removed. What is gone meanwhile, as by
 * the cleanup of another gate, is skipped.
 */
export async function removeStaleGateLogs(onRemoval: (removal: Removal) => void): Promise<void> {
  const root = getRepoRootDirpath()
  const done = upath.join(root, repo.root.doneWorks)
  for (const entry of (await unlessGone(fs.readdir(done, { withFileTypes: true }))) ?? []) {
    if (entry.isDirectory()) {
      await cleanDoneDirectory(root, upath.join(repo.root.doneWorks, entry.name), onRemoval)
    }
  }
}

async function cleanDoneDirectory(root: string, directory: string, onRemoval: (removal: Removal) => void) {
  const dirpath = upath.join(root, directory)
  try {
    for (const name of await fs.readdir(dirpath)) {
      if (GATE_LOG_NAME.test(name) && (await isStale(upath.join(dirpath, name)))) {
        const log = upath.join(directory, name)
        await attemptRemoval(log, onRemoval, () => {
          return fs.unlink(resolveRemovable(root, log))
        })
      }
    }
    if ((await fs.readdir(dirpath)).length === 0) {
      await attemptRemoval(directory, onRemoval, () => {
        return fs.rmdir(resolveRemovable(root, directory))
      })
    }
  } catch (error) {
    reportUnlessGone(directory, error, onRemoval)
  }
}

// A file that is gone is not: there is nothing to remove
async function isStale(filepath: string): Promise<boolean> {
  const stat = await unlessGone(fs.lstat(filepath))
  return stat !== undefined && Date.now() - stat.mtimeMs > KEPT_FOR_MS
}

async function attemptRemoval(path: string, onRemoval: (removal: Removal) => void, remove: () => Promise<void>) {
  try {
    await remove()
  } catch (error) {
    reportUnlessGone(path, error, onRemoval)
    return
  }
  onRemoval({ path })
}

function reportUnlessGone(path: string, error: unknown, onRemoval: (removal: Removal) => void) {
  if (!isNotFound(error)) {
    onRemoval({ path, error: toError(error).message })
  }
}
