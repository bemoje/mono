/**
 * Which paper the site gives, by a path the browser sent. It is only looked up among the papers of the pieces
 * `/api/site` lists, never joined to a folder, so a path that is none of them is refused alike, whether a file is
 * there or not. A listed one is read by the rule that also decides what `/api/site` lists (../pieces/paperPaths.ts).
 */
import type { RunGit } from '../git/runGit'
import type { WorkPiece } from '../pieces/pieces'
import { paperPathsOf } from '../status/statusGather'
import { readPaperFile } from '../pieces/paperPaths'

/** A path a paper of a piece may be at, with the piece and its folder. */
export type ListedPaper = { readonly path: string; readonly work: string; readonly folder: string }

/** The paths the papers of `pieces` may be at, each with its piece. */
export function listedPapers(main: string, pieces: readonly WorkPiece[]): ListedPaper[] {
  return pieces.flatMap((piece) => {
    return paperPathsOf(main, piece).map((file) => {
      return { path: file, work: piece.handle, folder: piece.folder }
    })
  })
}

/**
 * The text of the paper at `asked`, a path the browser sent, when it is one of `listed`.
 *
 * @throws {Error} With a plain reason, never the text, when it is not given.
 */
export function readPaper(
  main: string,
  asked: string,
  known: { readonly listed: readonly ListedPaper[]; readonly run: RunGit }
): string {
  const paper = known.listed.find((one) => {
    return one.path === asked
  })
  if (!paper) {
    throw new Error('no paper of a piece of this week has this path')
  }
  // From here on, the path is the server's own, as the listing made it
  const read = readPaperFile(main, paper.path, { folder: paper.folder, run: known.run })
  if ('refused' in read) {
    throw new Error(read.reason)
  }
  return read.text
}
