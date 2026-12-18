/**
 * Which paper the site gives, by a path the browser sent. It is only looked up among the papers of the works and tasks
 * `/api/site` lists, never joined to a folder, so a path that is none of them is refused alike, whether a file is
 * there or not. A listed one is read by the rule that also decides what `/api/site` lists (../works/paperJudging.ts).
 */
import type { RunGit } from '../git/runGit'
import type { WorkOrTask } from '../works/workOrTask'
import { hiddenPaperReason } from '../works/paperJudging'
import { paperPathsOf } from '../works/papers'
import { readPaperFile } from '../works/paperJudging'

/** The answer to a path that is no paper listed: the same whether it is recorded and hidden, or unknown. */
const NO_PAPER = 'no paper of a work or task of this week has this path'

/** A paper of a work or a task that is not hidden, with whose it is and its folder. */
export type ListedPaper = {
  readonly path: string
  readonly kind: WorkOrTask['kind']
  readonly handle: string
  readonly folder: string
}

/** The papers of `items` that are not hidden, as `/api/site` lists them, each with its work or task. */
export function listedPapers(mainCheckout: string, items: readonly WorkOrTask[], run: RunGit): ListedPaper[] {
  return items.flatMap((item) => {
    return paperPathsOf(mainCheckout, item).flatMap((file) => {
      const isHidden = hiddenPaperReason(mainCheckout, file, { folder: item.folder, run }) !== undefined
      return isHidden ? [] : [{ path: file, kind: item.kind, handle: item.handle, folder: item.folder }]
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
