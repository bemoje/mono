import type { RunGit } from '../git/runGit'
import type { WorkOrTask } from '../works/workOrTask'
import { hiddenPaperReason } from '../works/paperJudging'
import { paperPathsOf } from '../works/papers'
import { readPaperFile } from '../works/paperJudging'

// The answer to a path that is no paper listed: the same whether it is recorded
// and hidden, or unknown
const NO_PAPER = 'no paper of a work or task of this week has this path'

/** A paper of a work or a task that is not hidden, with whose it is and its directory. */
export type ListedPaper = {
  readonly path: string
  readonly kind: WorkOrTask['kind']
  readonly handle: string
  readonly directory: string
}

/** The papers of `items` that are not hidden, as `/api/site` lists them, each with its work or task. */
export function listedPapers(mainCheckout: string, items: readonly WorkOrTask[], run: RunGit): ListedPaper[] {
  return items.flatMap((item) => {
    return paperPathsOf(mainCheckout, item).flatMap((file) => {
      const isHidden = hiddenPaperReason(mainCheckout, file, { directory: item.directory, run }) !== undefined
      return isHidden ? [] : [{ path: file, kind: item.kind, handle: item.handle, directory: item.directory }]
    })
  })
}

/**
 * The text of the paper at `asked`, a path the browser sent, when it is one of
 * those listed. It is only looked up among them, never joined to a directory, so a
 * path that is none of them is refused alike, whether a file is there or not. A
 * listed one is read by the rule that also decides what the site lists.
 *
 * @throws With a plain reason, never the text, when it is not given.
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
  const read = readPaperFile(mainCheckout, paper.path, { directory: paper.directory, run: how.run })
  if ('refused' in read) {
    throw new Error(read.refused === 'hidden' ? NO_PAPER : `${paper.path} ${read.reason}`)
  }
  return read.text
}
