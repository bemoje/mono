import { STATE_FOLDER } from '../stateFolder'
import type { WorkOrTask } from './workOrTask'
import fs from 'node:fs'
import path from 'node:path'
import { folderOfHandle } from './workNames'
import { resolveRemovable } from '@bemoje/devkit/src/repo/files/resolveRemovable'
import { resolveWritable } from '@bemoje/devkit/src/repo/files/resolveWritable'
import { toError } from '@bemoje/fn/toError'

const DONE_FOLDER = `${STATE_FOLDER}/.done`

function madeFolderOf(item: WorkOrTask): string {
  return folderOfHandle(item.openedAt, item.handle)
}

function doneFolderOf(item: WorkOrTask): string {
  return `${DONE_FOLDER}/${path.posix.basename(madeFolderOf(item))}`
}

/**
 * The work or task with its folder where it is now. A folder is made in the state folder and moved among the closed
 * ones when its work or task closes; it is looked for in both places, so one closed before folders moved, or whose
 * folder is not there, is still found.
 */
export function located<Item extends WorkOrTask>(mainCheckout: string, item: Item): Item {
  return { ...item, folder: folderNow(mainCheckout, item) }
}

function folderNow(mainCheckout: string, item: WorkOrTask): string {
  const done = doneFolderOf(item)
  return item.closed && fs.existsSync(path.join(mainCheckout, done)) ? done : madeFolderOf(item)
}

/**
 * Moves the folder of a work or task among those of the closed ones, in one rename: it is moved whole or not at all.
 * Nothing for one with no folder.
 *
 * @returns The way back, for a close that is not written after all.
 * @throws When the rename fails (a file in it open, on Windows), a folder of that name is there already, or either is
 *   behind a link.
 */
export function moveFolderToDone(mainCheckout: string, item: WorkOrTask): () => void {
  const made = resolveRemovable(mainCheckout, madeFolderOf(item))
  const done = resolveRemovable(mainCheckout, doneFolderOf(item))
  if (!fs.existsSync(made)) {
    return () => {
      // Nothing was moved
    }
  }
  if (fs.existsSync(done)) {
    throw new Error(`${doneFolderOf(item)} is there already: ${madeFolderOf(item)} is not moved`)
  }
  fs.mkdirSync(resolveWritable(mainCheckout, DONE_FOLDER), { recursive: true })
  try {
    fs.renameSync(made, done)
  } catch (error) {
    const why = toError(error).message
    throw new Error(
      `${madeFolderOf(item)} cannot be moved to ${DONE_FOLDER} (${why}): the ${item.kind} stays open`,
      {
        cause: error,
      }
    )
  }
  return () => {
    fs.renameSync(done, made)
  }
}
