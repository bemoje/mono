import { isGitFailure } from '../git/isGitFailure'
import { isFileSystemError } from '../fileSystemError'
import { toError } from '@bemoje/fn/toError'
import type { IsAlive } from '../gates/gateRuns'
import type { Law } from '../laws/lawBook'
import type { PageMemory } from './pageMemory'
import type { ReadGit } from '../git/readGit'
import type { RunGit } from '../git/runGit'
import type { ShownWeek } from '../works/shownWeek'
import type { SiteFile } from './siteTypes'
import type { StatusFacts } from '../status/gatherStatus'
import type { WorkOrTask } from '../works/workOrTask'
import { LAW_BOOK_FILE } from '../laws/lawBookFile'
import { filesOfWorktree } from '../works/workFiles'
import { fingerprint } from './stamps'
import { gatherStanding } from '../status/gatherStatus'
import { hasWorktreeToRead } from '../works/workFiles'
import { paperPathsOf } from '../works/papers'
import { readStatusGit } from '../status/gatherStatus'
import { refsStamp } from './stamps'
import { shownWeek } from '../works/shownWeek'
import { waitingSpecPaths } from '../works/waitingSpecs'
import { withAgentsNow } from '../status/gatherStatus'
import { worktreePathOf } from '../git/worktrees'
import { worktreeStamp } from './stamps'

/** What the kept reads are made with. */
export type ReadingHow = {
  /** Waited for: only asked whether git ignores a paper outside the state directory. */
  readonly run: RunGit
  readonly readGit: ReadGit
  readonly memory: PageMemory
}

/**
 * The status of the main checkout, as the commands gather it: what stands of it is gathered again only when something
 * it is made of has changed, and the agents are read each time.
 */
export async function keptStatus(
  mainCheckout: string,
  how: ReadingHow & {
    readonly laws: readonly Law[]
    /** Milliseconds since 1970. */
    readonly now: number
    readonly isAlive: IsAlive
    /** Called with the week before anything is waited for, so that what only needs that is read meanwhile. */
    readonly onWeek?: (week: ShownWeek) => void
  }
): Promise<StatusFacts> {
  const week = shownWeek(mainCheckout, how.now)
  how.onWeek?.(week)
  const standing = await how.memory.recall('status', statusStamp(mainCheckout, week), async () => {
    const git = await readStatusGit(mainCheckout, week, how.readGit)
    return gatherStanding(mainCheckout, week, { run: how.run, laws: how.laws, git })
  })
  return withAgentsNow(mainCheckout, standing, how)
}

// All that what stands of the status is made of: the events, the branches, the
// law book, and the papers of the works and tasks and the specs that wait
function statusStamp(mainCheckout: string, { events, works, tasks }: ShownWeek): string {
  const papers = [...works, ...tasks].flatMap((item) => {
    return paperPathsOf(mainCheckout, item)
  })
  return [
    // An event never changes, so how many there are and the last one say which
    `${events.length} ${events.at(-1)?.id ?? ''}`,
    refsStamp(mainCheckout),
    fingerprint(mainCheckout, [LAW_BOOK_FILE, ...papers, ...waitingSpecPaths(mainCheckout)]),
  ].join('\n')
}

/**
 * The files of the worktree of an open work, read again only when its head, its index, dev, or anything under it has
 * changed; none for another, or when git cannot say.
 */
export async function keptWorktreeFiles(
  mainCheckout: string,
  item: WorkOrTask,
  how: ReadingHow
): Promise<SiteFile[] | undefined> {
  if (!hasWorktreeToRead(mainCheckout, item)) {
    return undefined
  }
  const worktree = worktreePathOf(mainCheckout, item.handle)
  const tree = await how.memory.treeStamp(worktree)
  const stamp = tree === undefined ? undefined : `${tree}\n${worktreeStamp(mainCheckout, worktree)}`
  try {
    return await how.memory.recall(`files ${item.handle}`, stamp, () => {
      return filesOfWorktree(mainCheckout, item.handle, how.readGit)
    })
  } catch (error) {
    // Its commits say what it did
    if (!isGitFailure(error) && !isFileSystemError(error)) {
      throw toError(error)
    }
    return undefined
  }
}
