/**
 * Where a piece's files are. Its folder is made at `.work/<date>-<handle>` and moved to `.work/.done/` when it closes
 * (`moveToDone`); `pieceNow` is the one place that says where it is, and finds it in either place, so a piece closed
 * before folders moved, or whose folder is not there, is still found. A path recorded while the folder was where it
 * was made (an old event's design or plan) is read as the same file where the folder is now.
 */
import { WORK_FOLDER } from '../workFolder'
import type { WorkPiece } from './pieces'
import fs from 'node:fs'
import path from 'node:path'
import { workFolder } from './workNames'

/** Where the folders of closed pieces are. */
const DONE_DIR = `${WORK_FOLDER}/.done`

/** Where a piece's folder was made. */
function madeFolderOf(piece: WorkPiece): string {
  return workFolder(piece.openedAt, piece.handle)
}

/** Where a piece's folder goes when it closes: `.work/.done/<the folder's name>`. */
function doneFolderOf(piece: WorkPiece): string {
  return `${DONE_DIR}/${path.posix.basename(madeFolderOf(piece))}`
}

/** `file` in `to` when it was in `from`. */
function movedPath(file: string | undefined, from: string, to: string): string | undefined {
  return file?.startsWith(`${from}/`) ? `${to}${file.slice(from.length)}` : file
}

/**
 * The piece with its folder, design and plan where they are now: under `.work/.done/` when it is closed and its
 * folder is there, else where the folder was made.
 */
export function pieceNow(main: string, piece: WorkPiece): WorkPiece {
  const [made, done] = [madeFolderOf(piece), doneFolderOf(piece)]
  const folder = piece.closed && fs.existsSync(path.join(main, done)) ? done : made
  const [design, plan] = [movedPath(piece.design, made, folder), movedPath(piece.plan, made, folder)]
  return { ...piece, folder, ...(design ? { design } : {}), ...(plan ? { plan } : {}) }
}

/**
 * Moves a piece's folder to `.work/.done/`, in one rename: it is moved whole or not at all. Nothing for a piece with
 * no folder. Gives the way back, for a close that is not written after all.
 *
 * @throws {Error} When the rename fails (a file in it open, on Windows) or a folder of that name is there already.
 */
export function moveToDone(main: string, piece: WorkPiece): () => void {
  const [made, done] = [path.join(main, madeFolderOf(piece)), path.join(main, doneFolderOf(piece))]
  if (!fs.existsSync(made)) {
    return () => {
      // Nothing was moved
    }
  }
  if (fs.existsSync(done)) {
    throw new Error(`${doneFolderOf(piece)} is there already: ${madeFolderOf(piece)} is not moved`)
  }
  fs.mkdirSync(path.dirname(done), { recursive: true })
  try {
    fs.renameSync(made, done)
  } catch (error) {
    const why = error instanceof Error ? error.message : String(error)
    throw new Error(`${madeFolderOf(piece)} cannot be moved to ${DONE_DIR} (${why}): the piece stays open`, {
      cause: error,
    })
  }
  return () => {
    fs.renameSync(done, made)
  }
}

/** A piece's design and plan: the path its event names, else the newest `*-design.md` / `*-plan.md` of `paths`. */
export function designAndPlanOf(
  piece: WorkPiece,
  paths: readonly string[]
): { readonly design?: string; readonly plan?: string } {
  const newest = (kind: 'design' | 'plan') => {
    return paths.find((file) => {
      return new RegExp(`(?:^|-)${kind}\\.md$`, 'i').test(path.basename(file))
    })
  }
  const design = piece.design ?? newest('design')
  const plan = piece.plan ?? newest('plan')
  return { ...(design ? { design } : {}), ...(plan ? { plan } : {}) }
}
