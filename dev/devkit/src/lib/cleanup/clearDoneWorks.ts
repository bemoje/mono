import type { Removal } from './Removal'
import { findMainCheckout } from './findMainCheckout'
import fs from 'fs-extra'
import { isNotFound } from './isNotFound'
import repo from '../../../../../repo.config.ts'
import { resolveRemovable } from '../../repo/files/resolveRemovable'
import { toError } from '@bemoje/fn/toError'
import upath from 'upath'

const KEPT_EXTENSIONS: ReadonlySet<string> = new Set(['.md', '.mjs', '.cjs', '.ts', '.mts', '.cts'])
const KEPT_AFTER_CHANGE_MS = 60 * 60 * 1000

type Clearing = { readonly main: string; readonly onRemoval: (removal: Removal) => void }

/**
 * Clears the done works of the main checkout: deletes every file under their directory that is no paper (`.md`) and no
 * script (`.mjs`, `.cjs`, `.ts`, `.mts`, `.cts`) and was last changed (ctime) more than an hour ago, and every directory
 * under it that is then empty. `onRemoval` is given each path as it is done with, with why when it cannot be read or
 * removed: it is left for the next run.
 */
export async function clearDoneWorks(onRemoval: (removal: Removal) => void): Promise<void> {
  const main = findMainCheckout()
  const doneWorks = upath.join(main, repo.root.doneWorks)
  await removeOrName(doneWorks, onRemoval, async () => {
    await clearDirectory(doneWorks, { main, onRemoval })
    // the directory of the done works itself stays
    return false
  })
}

// Depth first: a directory is found empty once what was under it is removed. A
// link is left as it is
async function clearDirectory(dirpath: string, clearing: Clearing): Promise<void> {
  for (const entry of await fs.readdir(dirpath, { withFileTypes: true })) {
    const path = upath.join(dirpath, entry.name)
    if (entry.isDirectory()) {
      await removeOrName(path, clearing.onRemoval, async () => {
        await clearDirectory(path, clearing)
        return removeIfEmpty(clearing.main, path)
      })
    } else if (entry.isFile()) {
      await removeOrName(path, clearing.onRemoval, () => {
        return removeIfOutdated(clearing.main, path)
      })
    }
  }
}

// Never throws, as a gate runs this. What is gone already is not named: another
// process may close a work meanwhile
async function removeOrName(
  path: string,
  onRemoval: (removal: Removal) => void,
  remove: () => Promise<boolean>
): Promise<void> {
  try {
    if (await remove()) {
      onRemoval({ path })
    }
  } catch (error) {
    if (!isNotFound(error)) {
      onRemoval({ path, error: toError(error).message })
    }
  }
}

async function removeIfEmpty(main: string, dirpath: string): Promise<boolean> {
  const { length } = await fs.readdir(dirpath)
  if (length) {
    return false
  }
  // Only while empty: what was written into it meanwhile stays
  await fs.rmdir(resolveRemovable(main, dirpath))
  return true
}

async function removeIfOutdated(main: string, filepath: string): Promise<boolean> {
  if (KEPT_EXTENSIONS.has(upath.extname(filepath))) {
    return false
  }
  const { ctimeMs } = await fs.stat(filepath)
  if (Date.now() - ctimeMs <= KEPT_AFTER_CHANGE_MS) {
    return false
  }
  await fs.remove(resolveRemovable(main, filepath))
  return true
}
