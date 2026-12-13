/**
 * Which files the site may read, and reading one. The path comes from the browser: it is only looked up among the
 * papers of the pieces `/api/site` lists, never joined to a folder, so a path that is none of them is refused alike,
 * whether a file is there or not. A listed paper is read only when it is where its path says (no link on the way),
 * not ignored by git unless it is in a piece's folder, a regular file of text, and at most `PAPER_MOST` bytes.
 */
import type { RunGit } from '../git/runGit'
import { WORK_DIR } from '../pieces/workNames'
import type { WorkPiece } from '../pieces/pieces'
import fs from 'node:fs'
import { paperPathsOf } from '../status/statusGather'
import { paperProblem } from '../pieces/paperPaths'
import path from 'node:path'

/** The most of a paper that is given; a larger one is opened from its path. */
const PAPER_MOST = 256 * 1024

/** A paper of a piece, by its path from the main checkout. */
export type ListedPaper = { readonly path: string; readonly work: string }

/** The papers of `pieces`, each with its piece. */
export function listedPapers(main: string, pieces: readonly WorkPiece[]): ListedPaper[] {
  return pieces.flatMap((piece) => {
    return paperPathsOf(main, piece).map((file) => {
      return { path: file, work: piece.handle }
    })
  })
}

/** Why a listed path is not where it says: it is a link, or lies behind one. Throws when it is not there. */
function linkProblem(main: string, file: string): string | undefined {
  let real: string
  try {
    real = fs.realpathSync(path.join(main, file))
  } catch {
    throw new Error(`${file} is not there`)
  }
  const [said, found] = [path.relative(main, path.resolve(main, file)), path.relative(fs.realpathSync(main), real)]
  return said === found ? undefined : `${file} is a link, or lies behind one: its text is not given`
}

/** The text of a file, read from what was opened: a regular file, at most `PAPER_MOST` bytes, no NUL byte. */
function readText(main: string, file: string): string {
  let fd: number
  try {
    fd = fs.openSync(path.join(main, file), 'r')
  } catch {
    throw new Error(`${file} cannot be read`)
  }
  try {
    const stat = fs.fstatSync(fd)
    if (!stat.isFile()) {
      throw new Error(`${file} is not a regular file`)
    }
    if (stat.size > PAPER_MOST) {
      throw new Error(`${file} is larger than ${PAPER_MOST / 1024} KB: open it from its path`)
    }
    const bytes = Buffer.alloc(stat.size)
    const read = fs.readSync(fd, bytes, 0, stat.size, 0)
    if (bytes.subarray(0, read).includes(0)) {
      throw new Error(`${file} is not text`)
    }
    return bytes.subarray(0, read).toString('utf8')
  } finally {
    fs.closeSync(fd)
  }
}

/**
 * The text of the paper at `asked`, a path the browser sent, when it is one of `listed`.
 *
 * @throws {Error} With a plain reason, never the text, when it is not given.
 */
export function readPaper(
  main: string,
  asked: string,
  known: { readonly listed: readonly ListedPaper[]; readonly pieces: readonly WorkPiece[]; readonly run: RunGit }
): string {
  const paper = known.listed.find((one) => {
    return one.path === asked
  })
  if (!paper) {
    throw new Error('no paper of a piece of this week has this path')
  }
  // From here on, the path is the server's own, as the listing made it
  const file = paper.path
  const problem = paperProblem(main, file, known.run)
  if (problem) {
    throw new Error(problem)
  }
  const isInPieceFolder = known.pieces.some((piece) => {
    return file.startsWith(`${piece.folder}/`)
  })
  if (file.startsWith(`${WORK_DIR}/`) && !isInPieceFolder) {
    throw new Error(`${file} is ignored by git and in no piece's folder: its text is not given`)
  }
  const link = linkProblem(main, file)
  if (link) {
    throw new Error(link)
  }
  return readText(main, file)
}
