import type { RecordingContext } from './recordingContext'
import type { RemovalHow } from './worktreeRemoval'
import type { RunGit } from '../git/runGit'
import type { Work } from '../works/works'
import type { WorkOrTask } from '../works/workOrTask'
import { DEV_REF } from '../git/branches'
import { REAL_REMOVAL_HOW } from './worktreeRemoval'
import { agentName } from '../agents/agentStatus'
import { agentStateAt } from '../agents/agentStatus'
import { branchRef } from '../git/branches'
import { closeWork } from './closeCommands'
import { closeWorkOrTask } from './closeCommands'
import { commitOf } from '../git/branches'
import { commitsLackedBy } from '../git/branches'
import { currentBranchOf } from '../git/branches'
import { deleteBranch } from '../git/worktrees'
import { deleteOriginBranch } from '../git/originBranch'
import { fetchOrigin } from '../git/originBranch'
import { gatherStatus } from '../status/gatherStatus'
import { hasBranch } from '../git/branches'
import { isWorktree } from '../git/worktrees'
import { located } from '../works/workDirectories'
import { namedBy } from '../works/workOrTask'
import { originTipOf } from '../git/originBranch'
import { removeWorktreeAndLeftovers } from './worktreeRemoval'
import { requireOneOpenWorkOrTask } from '../works/requireOneOpenWorkOrTask'
import { uncommittedFilesIn } from '../git/worktrees'
import { worksOf } from '../works/works'
import { worktreePathOf } from '../git/worktrees'

type GiveUpAsked = {
  /** Not needed when one is open. */
  readonly name: string | undefined
  /** The owner agreed to lose the commits of its branch. */
  readonly losesCommits: boolean
}

// What would be lost with the worktree and the branch of a work
type Held = {
  // The commits that dev lacks
  readonly commits: readonly string[]
  readonly uncommitted: readonly string[]
  // Its worktree is on another branch, or on none, whose commits nobody listed
  readonly isElsewhere: boolean
}

/**
 * Closes the open work or task that is asked for as given up. The worktree and the branch of a work go before it closes,
 * so that a removal git refuses closes nothing: at once when nothing would be lost with them, else only when the commits
 * may be lost, and then how to bring them back is said. Those a work left when it was given up go by the same, later.
 *
 * @throws When an agent of the work runs, or, where its commits may be lost, a file in its worktree is in no commit.
 */
export async function giveUpWork(
  context: RecordingContext,
  asked: GiveUpAsked,
  how: RemovalHow = REAL_REMOVAL_HOW
): Promise<WorkOrTask> {
  const { mainCheckout } = context
  const item = requireToGiveUp(context, asked.name)
  if (item.kind === 'task') {
    return closeWorkOrTask(context, { name: item.handle, outcome: 'given-up' })
  }
  if (hasBranch(mainCheckout, item.handle, how.run)) {
    await removeOrLeave(context, { work: item, losesCommits: asked.losesCommits }, how)
  }
  return item.closed ? located(mainCheckout, item) : closeWork(context, item.handle, 'given-up')
}

// The one open that is named, or a work given up before, whose branch may be
// there still
function requireToGiveUp({ events }: RecordingContext, name: string | undefined): WorkOrTask {
  const [only, ...others] = name === undefined ? [] : namedBy(worksOf(events), name)
  return only?.closed?.outcome === 'given-up' && others.length === 0
    ? only
    : requireOneOpenWorkOrTask(events, name)
}

async function removeOrLeave(
  context: RecordingContext,
  { work, losesCommits }: { readonly work: Work; readonly losesCommits: boolean },
  how: RemovalHow
): Promise<void> {
  const { mainCheckout } = context
  const { handle } = work
  if (context.by !== 'lead') {
    throw new Error(`${handle} is given up from the main checkout (${mainCheckout}), as its worktree goes`)
  }
  requireNoneRunning(mainCheckout, handle, how.run)
  const held = heldBy(mainCheckout, handle, how.run)
  const isNothingLost = held.commits.length + held.uncommitted.length === 0 && !held.isElsewhere
  if (isNothingLost) {
    await removeWorktreeAndLeftovers(mainCheckout, handle, how)
    deleteBranch(mainCheckout, handle, how.run)
    return
  }
  if (!losesCommits) {
    how.say(leftText(mainCheckout, handle, held))
    return
  }
  await removeWithCommits(mainCheckout, { handle, held }, how)
}

function requireNoneRunning(mainCheckout: string, handle: string, run: RunGit): void {
  const now = Date.now()
  // No laws: they decide nothing of this, and a broken law book does not stop
  // it
  const status = gatherStatus(mainCheckout, { run, laws: [] }).works.find((one) => {
    return one.work.handle === handle
  })
  const running = (status?.agents ?? []).flatMap((agent) => {
    return agentStateAt(agent, now) === 'running' ? [agentName(agent)] : []
  })
  if (running.length > 0) {
    throw new Error(`${handle} is not given up: its agent ${running.join(', ')} is running. Stop it first`)
  }
}

function heldBy(mainCheckout: string, handle: string, run: RunGit): Held {
  const worktree = worktreePathOf(mainCheckout, handle)
  const isThere = isWorktree(mainCheckout, handle, run)
  return {
    commits: commitsLackedBy({ of: branchRef(handle), lackedBy: DEV_REF }, mainCheckout, run),
    uncommitted: isThere ? uncommittedFilesIn(worktree, run) : [],
    isElsewhere: isThere && currentBranchOf(worktree, run) !== handle,
  }
}

function leftText(mainCheckout: string, handle: string, held: Held): string {
  const { commits, uncommitted } = held
  const lost = [
    ...(commits.length > 0 ? [`commits that dev lacks: ${commits.length}`] : []),
    ...(uncommitted.length > 0 ? [`files in no commit: ${uncommitted.length}`] : []),
  ].join(', ')
  return `Left as they are: the branch ${handle} and ${worktreePathOf(mainCheckout, handle)}${lost && ` (${lost})`}. Once the owner agrees to lose them: yarn work close ${handle} --given-up --lose-commits`
}

async function removeWithCommits(
  mainCheckout: string,
  { handle, held }: { readonly handle: string; readonly held: Held },
  how: RemovalHow
): Promise<void> {
  const worktree = worktreePathOf(mainCheckout, handle)
  if (held.isElsewhere) {
    throw new Error(`${worktree} is not on the branch ${handle}: git switch ${handle} there first`)
  }
  if (held.uncommitted.length > 0) {
    const files = held.uncommitted.join('\n  ')
    throw new Error(
      `${worktree} has files in no commit: commit them first, so they can be brought back:\n  ${files}`
    )
  }
  const tip = commitOf(branchRef(handle), mainCheckout, how.run)
  const originTip = originTipOf(mainCheckout, handle, how.run)
  if (originTip) {
    // So that its commits are here to be brought back
    fetchOrigin(mainCheckout, how.run)
  }
  await removeWorktreeAndLeftovers(mainCheckout, handle, how)
  // Forced, as the owner agreed to lose its commits
  how.run(['branch', '-D', handle], mainCheckout)
  how.say(`While git keeps its commits, this brings them back: git branch ${handle} ${tip}`)
  if (originTip) {
    deleteOriginBranch(mainCheckout, handle, how.run)
  }
  if (originTip && originTip !== tip) {
    how.say(`And this those of its branch on the origin: git branch ${handle}-origin ${originTip}`)
  }
}
