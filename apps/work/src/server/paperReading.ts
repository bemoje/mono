/**
 * Which paper the site gives, by a path the browser sent. It is only looked up among the papers of the works
 * `/api/site` lists, never joined to a folder, so a path that is none of them is refused alike, whether a file is
 * there or not. A listed one is read by the rule that also decides what `/api/site` lists (../works/paperJudging.ts).
 */
import type { RunGit } from '../git/runGit'
import type { Work } from '../works/works'
import { hiddenPaperReason } from '../works/paperJudging'
import { paperPathsOf } from '../works/papers'
import { readPaperFile } from '../works/paperJudging'

/** The answer to a path that is no paper listed: the same whether it is recorded and hidden, or unknown. */
const NO_PAPER = 'no paper of a work of this week has this path'

/** A paper of a work that is not hidden, with the work and its folder. */
export type ListedPaper = { readonly path: string; readonly work: string; readonly folder: string }

/** The papers of `works` that are not hidden, as `/api/site` lists them, each with its work. */
export function listedPapers(mainCheckout: string, works: readonly Work[], run: RunGit): ListedPaper[] {
  return works.flatMap((work) => {
    return paperPathsOf(mainCheckout, work).flatMap((file) => {
      const isHidden = hiddenPaperReason(mainCheckout, file, { folder: work.folder, run }) !== undefined
      return isHidden ? [] : [{ path: file, work: work.handle, folder: work.folder }]
    })
  })
}

/**
 * The text of the paper at `asked`, a path the browser sent, when it is one of `listed`.
 *
 * @throws {Error} With a plain reason, never the text, when it is not given.
 */
export function readPaper(
  mainCheckout: string,
  asked: string,
  how: { readonly listed: readonly ListedPaper[]; readonly run: RunGit }
): string {
  const paper = how.listed.find((one) => {
    return one.path === asked
  })
  if (!paper) {
    throw new Error(NO_PAPER)
  }
  // From here on, the path is the server's own, as the listing made it
  const read = readPaperFile(mainCheckout, paper.path, { folder: paper.folder, run: how.run })
  if ('refused' in read) {
    throw new Error(read.refused === 'hidden' ? NO_PAPER : `${paper.path} ${read.reason}`)
  }
  return read.text
}
