/**
 * Where a work's folder is. It is made at `.work/<date>-<handle>` and moved to `.work/.done/` when the work closes
 * (`moveWorkFolderToDone`); `locatedWork` is the one place that says where it is, and finds it in either place, so
 * a work closed before folders moved, or whose folder is not there, is still found. A path recorded while the folder
 * was where it was made (an old event's design or plan) is read as the same file where the folder is now.
 */
import { STATE_FOLDER } from '../stateFolder'
import type { Work } from './works'
import fs from 'node:fs'
import path from 'node:path'
import { workFolder } from './workNames'
import { toError } from '@bemoje/object/toError'

/** Where the folders of closed works are. */
const DONE_FOLDER = `${STATE_FOLDER}/.done`

/** Where a work's folder was made. */
function madeFolderOf(work: Work): string {
  return workFolder(work.openedAt, work.handle)
}

/** Where a work's folder goes when it closes: `.work/.done/<the folder's name>`. */
function doneFolderOf(work: Work): string {
  return `${DONE_FOLDER}/${path.posix.basename(madeFolderOf(work))}`
}

/** `file` in `to` when it was in `from`. */
function pathAfterMove(file: string | undefined, from: string, to: string): string | undefined {
  return file?.startsWith(`${from}/`) ? `${to}${file.slice(from.length)}` : file
}

/**
 * The work with its folder, design and plan where they are now: under `.work/.done/` when it is closed and its
 * folder is there, else where the folder was made.
 */
export function locatedWork(mainCheckout: string, work: Work): Work {
  const [made, done] = [madeFolderOf(work), doneFolderOf(work)]
  const folder = work.closed && fs.existsSync(path.join(mainCheckout, done)) ? done : made
  const [design, plan] = [pathAfterMove(work.design, made, folder), pathAfterMove(work.plan, made, folder)]
  return { ...work, folder, ...(design ? { design } : {}), ...(plan ? { plan } : {}) }
}

/**
 * Moves a work's folder to `.work/.done/`, in one rename: it is moved whole or not at all. Nothing for a work with
 * no folder.
 *
 * @returns The way back, for a close that is not written after all.
 * @throws {Error} When the rename fails (a file in it open, on Windows) or a folder of that name is there already.
 */
export function moveWorkFolderToDone(mainCheckout: string, work: Work): () => void {
  const [made, done] = [path.join(mainCheckout, madeFolderOf(work)), path.join(mainCheckout, doneFolderOf(work))]
  if (!fs.existsSync(made)) {
    return () => {
      // Nothing was moved
    }
  }
  if (fs.existsSync(done)) {
    throw new Error(`${doneFolderOf(work)} is there already: ${madeFolderOf(work)} is not moved`)
  }
  fs.mkdirSync(path.dirname(done), { recursive: true })
  try {
    fs.renameSync(made, done)
  } catch (error) {
    const why = toError(error).message
    throw new Error(`${madeFolderOf(work)} cannot be moved to ${DONE_FOLDER} (${why}): the work stays open`, {
      cause: error,
    })
  }
  return () => {
    fs.renameSync(done, made)
  }
}
