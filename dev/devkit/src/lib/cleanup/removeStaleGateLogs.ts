import type { Removal } from './Removal'
import fs from 'fs-extra'
import { getRepoRootDirpath } from '../../repo/workspaces/getRepoRootDirpath'
import repo from '../../../../../repo.config.ts'
import { resolveRemovable } from '../../repo/files/resolveRemovable'
import { toError } from '@bemoje/fn/toError'
import upath from 'upath'

const GATE_LOG_NAME = /^gate.*\.log$/
// A younger log may be that of a gate that still runs, which would go on
// writing to a deleted file
const KEPT_FOR_MS = 60 * 60 * 1000

/**
 * Removes the gate logs of closed works and tasks that were last written over an hour ago, then their folders that are
 * empty. `onRemoval` is given each as it is done with, with why when it cannot be removed. What is gone meanwhile, as by
 * the cleanup of another gate, is skipped.
 */
export async function removeStaleGateLogs(onRemoval: (removal: Removal) => void): Promise<void> {
  const root = getRepoRootDirpath()
  const done = upath.join(root, repo.root.doneWorks)
  if (!(await fs.pathExists(done))) {
    return
  }
  for (const entry of await fs.readdir(done, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      await cleanDoneFolder(root, upath.join(repo.root.doneWorks, entry.name), onRemoval)
    }
  }
}

async function cleanDoneFolder(root: string, folder: string, onRemoval: (removal: Removal) => void) {
  const dirpath = upath.join(root, folder)
  try {
    for (const name of await fs.readdir(dirpath)) {
      if (GATE_LOG_NAME.test(name) && (await isStale(upath.join(dirpath, name)))) {
        const log = upath.join(folder, name)
        await attemptRemoval(log, onRemoval, () => {
          return fs.unlink(resolveRemovable(root, log))
        })
      }
    }
    if ((await fs.readdir(dirpath)).length === 0) {
      await attemptRemoval(folder, onRemoval, () => {
        return fs.rmdir(resolveRemovable(root, folder))
      })
    }
  } catch (error) {
    reportUnlessGone(folder, error, onRemoval)
  }
}

// A file that is gone is not: there is nothing to remove
async function isStale(filepath: string): Promise<boolean> {
  try {
    return Date.now() - (await fs.lstat(filepath)).mtimeMs > KEPT_FOR_MS
  } catch (error) {
    if (isNotFound(error)) {
      return false
    }
    throw toError(error)
  }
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

function isNotFound(error: unknown): boolean {
  return error instanceof Error && 'code' in error && error.code === 'ENOENT'
}
