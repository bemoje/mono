/**
 * Where the folder of a work or a task is. It is made at `.work/<date>-<handle>` and moved to `.work/.done/` when it
 * closes (`moveFolderToDone`); `folderNow` is the one place that says where it is, and finds it in either place, so
 * one closed before folders moved, or whose folder is not there, is still found. A path recorded while the folder
 * was where it was made (an old event's design or plan) is read as the same file where the folder is now.
 */
import { STATE_FOLDER } from '../stateFolder'
import type { Task } from '../tasks/tasks'
import type { Work } from './works'
import type { WorkOrTask } from './workOrTask'
import fs from 'node:fs'
import path from 'node:path'
import { folderOfHandle } from './workNames'
import { toError } from '@bemoje/object/toError'

/** Where the folders of closed works and tasks are. */
const DONE_FOLDER = `${STATE_FOLDER}/.done`

/** Where its folder was made. */
function madeFolderOf(item: WorkOrTask): string {
  return folderOfHandle(item.openedAt, item.handle)
}

/** Where its folder goes when it closes: `.work/.done/<the folder's name>`. */
function doneFolderOf(item: WorkOrTask): string {
  return `${DONE_FOLDER}/${path.posix.basename(madeFolderOf(item))}`
}

/** `file` in `to` when it was in `from`. */
function pathAfterMove(file: string | undefined, from: string, to: string): string | undefined {
  return file?.startsWith(`${from}/`) ? `${to}${file.slice(from.length)}` : file
}

/** The work with its folder, design and plan where they are now (`folderNow`). */
export function locatedWork(mainCheckout: string, work: Work): Work {
  const folder = folderNow(mainCheckout, work)
  const made = madeFolderOf(work)
  const [design, plan] = [pathAfterMove(work.design, made, folder), pathAfterMove(work.plan, made, folder)]
  return { ...work, folder, ...(design ? { design } : {}), ...(plan ? { plan } : {}) }
}

/** The task with its folder where it is now (`folderNow`). */
export function locatedTask(mainCheckout: string, task: Task): Task {
  return { ...task, folder: folderNow(mainCheckout, task) }
}

/** Where its folder is now: under `.work/.done/` when it is closed and its folder is there, else where it was made. */
function folderNow(mainCheckout: string, item: WorkOrTask): string {
  const done = doneFolderOf(item)
  return item.closed && fs.existsSync(path.join(mainCheckout, done)) ? done : madeFolderOf(item)
}

/**
 * Moves the folder of a work or task to `.work/.done/`, in one rename: it is moved whole or not at all. Nothing for
 * one with no folder.
 *
 * @returns The way back, for a close that is not written after all.
 * @throws {Error} When the rename fails (a file in it open, on Windows) or a folder of that name is there already.
 */
export function moveFolderToDone(mainCheckout: string, item: WorkOrTask): () => void {
  const [made, done] = [path.join(mainCheckout, madeFolderOf(item)), path.join(mainCheckout, doneFolderOf(item))]
  if (!fs.existsSync(made)) {
    return () => {
      // Nothing was moved
    }
  }
  if (fs.existsSync(done)) {
    throw new Error(`${doneFolderOf(item)} is there already: ${madeFolderOf(item)} is not moved`)
  }
  fs.mkdirSync(path.dirname(done), { recursive: true })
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
