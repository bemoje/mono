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
 * empty. `onRemoval` is given each as it is done with, with why when it cannot be removed.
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
        onRemoval(
          await attemptRemoval(log, () => {
            return fs.unlink(resolveRemovable(root, log))
          })
        )
      }
    }
    if ((await fs.readdir(dirpath)).length === 0) {
      onRemoval(
        await attemptRemoval(folder, () => {
          return fs.rmdir(resolveRemovable(root, folder))
        })
      )
    }
  } catch (error) {
    onRemoval({ path: folder, error: toError(error).message })
  }
}

async function isStale(filepath: string): Promise<boolean> {
  return Date.now() - (await fs.lstat(filepath)).mtimeMs > KEPT_FOR_MS
}

async function attemptRemoval(path: string, remove: () => Promise<void>): Promise<Removal> {
  try {
    await remove()
    return { path }
  } catch (error) {
    return { path, error: toError(error).message }
  }
}
