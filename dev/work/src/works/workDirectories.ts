import { DONE_DIRECTORY } from '../stateDirectory'
import type { WorkOrTask } from './workOrTask'
import fs from 'node:fs'
import path from 'node:path'
import { directoryOfHandle } from './workNames'
import { resolveRemovable } from '@bemoje/devkit/src/repo/files/resolveRemovable'
import { resolveWritable } from '@bemoje/devkit/src/repo/files/resolveWritable'
import { toError } from '@bemoje/fn/toError'

function madeDirectoryOf(item: WorkOrTask): string {
  return directoryOfHandle(item.openedAt, item.handle)
}

function doneDirectoryOf(item: WorkOrTask): string {
  return `${DONE_DIRECTORY}/${path.posix.basename(madeDirectoryOf(item))}`
}

/**
 * The work or task with its directory where it is now. A directory is made in the state directory and moved among the closed
 * ones when its work or task closes; it is looked for in both places, so one closed before directories moved, or whose
 * directory is not there, is still found.
 */
export function located<Item extends WorkOrTask>(mainCheckout: string, item: Item): Item {
  return { ...item, directory: directoryNow(mainCheckout, item) }
}

function directoryNow(mainCheckout: string, item: WorkOrTask): string {
  const done = doneDirectoryOf(item)
  return item.closed && fs.existsSync(path.join(mainCheckout, done)) ? done : madeDirectoryOf(item)
}

/**
 * Moves the directory of a work or task among those of the closed ones, in one rename: it is moved whole or not at all.
 * Nothing for one with no directory.
 *
 * @returns The way back, for a close that is not written after all.
 * @throws When the rename fails (a file in it open, on Windows), a directory of that name is there already, or either is
 *   behind a link.
 */
export function moveDirectoryToDone(mainCheckout: string, item: WorkOrTask): () => void {
  const made = resolveRemovable(mainCheckout, madeDirectoryOf(item))
  const done = resolveRemovable(mainCheckout, doneDirectoryOf(item))
  if (!fs.existsSync(made)) {
    return () => {
      // Nothing was moved
    }
  }
  if (fs.existsSync(done)) {
    throw new Error(`${doneDirectoryOf(item)} is there already: ${madeDirectoryOf(item)} is not moved`)
  }
  fs.mkdirSync(resolveWritable(mainCheckout, DONE_DIRECTORY), { recursive: true })
  try {
    fs.renameSync(made, done)
  } catch (error) {
    const why = toError(error).message
    throw new Error(
      `${madeDirectoryOf(item)} cannot be moved to ${DONE_DIRECTORY} (${why}): the ${item.kind} stays open`,
      {
        cause: error,
      }
    )
  }
  return () => {
    fs.renameSync(done, made)
  }
}
