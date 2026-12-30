import type { LandFacts } from '../works/landing'
import type { PullRequest } from '../git/pullRequest'
import type { RecordingContext } from './recordingContext'
import type { RemovalHow } from './worktreeRemoval'
import type { RunGh } from '../git/pullRequest'
import type { RunYarn } from '../runYarn'
import type { Work } from '../works/works'
import type { WorkStatus } from '../status/gatherStatus'
import { DEV_REF } from '../git/branches'
import { ORIGIN_DEV_REF } from '../git/branches'
import { REAL_REMOVAL_HOW } from './worktreeRemoval'
import { agentStateAt } from '../agents/agentStatus'
import { appendEvents } from '../database/eventsTable'
import { branchRef } from '../git/branches'
import { closeWork } from './closeCommands'
import { commitOf } from '../git/branches'
import { commitsLackedBy } from '../git/branches'
import { conflictedFilesIn } from '../git/worktrees'
import { currentBranchOf } from '../git/branches'
import { deleteBranch } from '../git/worktrees'
import { deleteOriginBranch } from '../git/originBranch'
import { fastForward } from '../git/fastForward'
import { fetchOrigin } from '../git/originBranch'
import fs from 'node:fs'
import { gatherStatus } from '../status/gatherStatus'
import { hasBranch } from '../git/branches'
import { hasOwnerReview } from '../works/landing'
import { isAncestor } from '../git/branches'
import { isGateRunning } from '../gates/gateRuns'
import { isLanded } from '../works/landing'
import { isMergeLackedBy } from '../git/branches'
import { isProcessAlive } from '../gates/processAlive'
import { isSamePath } from '../isSamePath'
import { isWorktree } from '../git/worktrees'
import { landRefusal } from '../works/landing'
import { located } from '../works/workDirectories'
import { mainBranchRefusal } from '../works/landing'
import { markPullRequestReady } from '../git/pullRequest'
import { mergedRefusal } from '../works/landing'
import { mergesText } from '../works/landing'
import { originTipOf } from '../git/originBranch'
import { passOfTree } from '../works/gatePasses'
import { readEvents } from '../database/eventsTable'
import { readPullRequest } from '../git/pullRequest'
import { readUnendedGateRuns } from '../database/gateRunsTable'
import { removeWorktreeAndLeftovers } from './worktreeRemoval'
import { requireOneOpenWork } from '../works/works'
import { resolveWritable } from '@bemoje/devkit/src/repo/files/resolveWritable'
import { runGh } from '../git/pullRequest'
import { runYarn } from '../runYarn'
import { treeOf } from '../git/branches'
import { uncommittedFilesIn } from '../git/worktrees'
import { unfinishedIn } from '../git/worktrees'
import { unfinishedText } from '../works/landing'
import { wordsOfFailure } from '../git/runFailure'
import { worksOf } from '../works/works'
import { worktreePathOf } from '../git/worktrees'

/** What a work is landed with. */
export type LandHow = RemovalHow & { readonly runYarn: RunYarn; readonly runGh: RunGh }

type Landing = {
  readonly context: RecordingContext
  readonly work: Work
  // Of its worktree, whether or not it is there: absolute
  readonly worktree: string
  readonly how: LandHow
}

const GATE = 'prepush'
const GATE_LOG_NAME = 'gate-land.log'
const GATE_LOG_LINES_SHOWN = 40
const DEV_MOVED = 'dev has got other commits since, which no gate has seen with it'

/**
 * Lands the open work `name` names on dev and closes it: rebases its branch on the local dev, passes `yarn prepush`,
 * fast-forwards the dev of the main checkout to it, pushes that, and removes its worktree and branch. Nothing is
 * forced. A work the owner reviews is never rebased, as its branch is pushed: dev is merged into it, its pull request
 * is marked ready, and once the owner has merged that, dev is brought to the origin's.
 *
 * Each step finds out by itself whether it is done, so a landing that stopped is run again and goes on.
 *
 * @throws At a step that cannot be done, saying what happened and what to do; also once the pull request waits for the
 *   owner.
 */
export async function landWork(
  context: RecordingContext,
  name: string,
  how: LandHow = { ...REAL_REMOVAL_HOW, runYarn, runGh }
): Promise<Work> {
  const { mainCheckout, events } = context
  const work = located(mainCheckout, requireOneOpenWork(worksOf(events), name))
  const landing: Landing = { context, work, worktree: worktreePathOf(mainCheckout, work.handle), how }
  if (context.by !== 'lead') {
    throw stopOf(landing, `run it from the main checkout (${mainCheckout}), as its worktree goes`)
  }
  const status = statusOf(landing)
  const isReviewed = hasOwnerReview(status.definition)
  if (!isLanded(events, work.handle, standingOfBranch(landing))) {
    await (isReviewed ? landReviewed(landing, status) : landOnDev(landing, status))
  }
  await removeWorktreeAndBranch(landing, isReviewed)
  return closeWork(context, work.handle, 'done')
}

function statusOf({ context, work, how }: Landing): WorkStatus {
  // No laws: they decide nothing of a landing, and a broken law book does not
  // stop this. There is one, as the work is open
  return gatherStatus(context.mainCheckout, { run: how.run, laws: [] }).works.find((one) => {
    return one.work.handle === work.handle
  })!
}

function standingOfBranch({ context, work, how }: Landing): 'gone' | 'in-dev' | 'ahead' {
  const { mainCheckout } = context
  if (!hasBranch(mainCheckout, work.handle, how.run)) {
    return 'gone'
  }
  const isInDev = isAncestor({ ancestor: branchRef(work.handle), of: DEV_REF }, mainCheckout, how.run)
  return isInDev ? 'in-dev' : 'ahead'
}

async function landOnDev(landing: Landing, status: WorkStatus): Promise<void> {
  const facts = { ...factsOf(landing, status), mainBranch: mainBranchOf(landing) }
  stopWhen(landing, landRefusal(facts))
  fetchOriginOrStop(landing)
  const missing = commitsOf(landing, { of: ORIGIN_DEV_REF, lackedBy: DEV_REF })
  stopWhen(landing, landRefusal({ ...facts, missing }))
  rebaseOnDev(landing)
  const tip = await gatedTipOf(landing)
  if (!isAncestor({ ancestor: DEV_REF, of: tip }, landing.worktree, landing.how.run)) {
    throw stopToRepeat(landing, DEV_MOVED)
  }
  await bringDevTo(landing, tip)
  pushDev(landing, tip)
  recordLanded(landing, tip)
}

async function landReviewed(landing: Landing, status: WorkStatus): Promise<void> {
  const { context, work, how } = landing
  const pull = orStop(landing, 'its pull request cannot be read', () => {
    return readPullRequest(context.mainCheckout, work.handle, how.runGh)
  })
  if (!pull) {
    throw stopOf(landing, 'the owner reviews it, and it has no pull request: open one, as /work says')
  }
  if (pull.state === 'CLOSED') {
    const givesUp = `yarn work close ${work.handle} --given-up`
    throw stopOf(landing, `its pull request is closed, not merged: ask the owner, or ${givesUp}: ${pull.url}`)
  }
  if (pull.state === 'OPEN') {
    await makeReadyForOwner(landing, status, pull)
    throw stopToRepeat(landing, `its pull request is ready, and the owner merges it: ${pull.url}`)
  }
  await takeMergedIntoDev(landing, status)
}

async function makeReadyForOwner(landing: Landing, status: WorkStatus, pull: PullRequest): Promise<void> {
  const { work, worktree, how } = landing
  stopWhen(landing, landRefusal(factsOf(landing, status)))
  fetchOriginOrStop(landing)
  mergeDevIntoBranch(landing)
  await gatedTipOf(landing)
  pushBranch(landing)
  if (pull.isDraft) {
    orStop(landing, 'its pull request is not marked ready', () => {
      markPullRequestReady(worktree, work.handle, how.runGh)
    })
  }
}

async function takeMergedIntoDev(landing: Landing, status: WorkStatus): Promise<void> {
  const { context, work, how } = landing
  const { handle, running, hasBranch: isBranchThere } = factsOf(landing, status)
  const mainBranch = mainBranchOf(landing)
  stopWhen(landing, mergedRefusal({ handle, running, hasBranch: isBranchThere, mainBranch }))
  fetchOriginOrStop(landing)
  const notMerged = commitsOf(landing, { of: branchRef(work.handle), lackedBy: ORIGIN_DEV_REF })
  if (notMerged.length > 0) {
    const why = `Made after the merge, they need a pull request of their own. Merged by squash or rebase, they are there under other shas: once the owner agrees, git worktree remove and git branch -D, then yarn work close ${work.handle}`
    throw stopOf(landing, `the dev of the origin lacks commits of its branch:${listOf(notMerged)}\n${why}`)
  }
  const notPushed = commitsOf(landing, { of: DEV_REF, lackedBy: ORIGIN_DEV_REF })
  const notPulled = commitsOf(landing, { of: ORIGIN_DEV_REF, lackedBy: DEV_REF })
  if (notPushed.length > 0 && notPulled.length > 0) {
    throw stopToRepeat(landing, `the local dev and that of the origin differ: pull and push, as /push says`)
  }
  await bringDevTo(landing, commitOf(ORIGIN_DEV_REF, context.mainCheckout, how.run))
  recordLanded(landing, commitOf(branchRef(work.handle), context.mainCheckout, how.run))
}

function factsOf({ context, work, worktree, how }: Landing, status: WorkStatus): LandFacts {
  const { mainCheckout } = context
  const { run } = how
  const now = Date.now()
  const running = status.agents.flatMap((agent) => {
    return agentStateAt(agent, now) === 'running' ? [`${agent.role} ${agent.id}`] : []
  })
  return {
    handle: work.handle,
    stage: status.stage,
    subtasks: status.subtasks,
    running,
    ...gateRunningIn(worktree, mainCheckout, now),
    hasBranch: hasBranch(mainCheckout, work.handle, run),
    ...(isWorktree(mainCheckout, work.handle, run) ? { worktree: worktreeFactsOf(worktree, how) } : {}),
  }
}

function gateRunningIn(worktree: string, mainCheckout: string, now: number): Pick<LandFacts, 'gate'> {
  const run = readUnendedGateRuns(mainCheckout).find((one) => {
    return isSamePath(one.checkout, worktree) && isGateRunning(one, now, isProcessAlive)
  })
  return run ? { gate: run.gate } : {}
}

function worktreeFactsOf(worktree: string, { run }: LandHow): NonNullable<LandFacts['worktree']> {
  const unfinished = unfinishedIn(worktree, run)
  return {
    branch: currentBranchOf(worktree, run),
    ...(unfinished ? { unfinished } : {}),
    uncommitted: uncommittedFilesIn(worktree, run),
  }
}

function mainBranchOf({ context, how }: Landing): string {
  return currentBranchOf(context.mainCheckout, how.run)
}

function commitsOf(landing: Landing, refs: { readonly of: string; readonly lackedBy: string }): string[] {
  return commitsLackedBy(refs, landing.context.mainCheckout, landing.how.run)
}

function fetchOriginOrStop(landing: Landing): void {
  orStop(landing, 'the origin cannot be asked for its dev', () => {
    fetchOrigin(landing.context.mainCheckout, landing.how.run)
  })
}

function rebaseOnDev(landing: Landing): void {
  const { work, worktree, how } = landing
  const branch = branchRef(work.handle)
  if (isAncestor({ ancestor: DEV_REF, of: branch }, worktree, how.run)) {
    return
  }
  if (isMergeLackedBy({ of: branch, lackedBy: DEV_REF }, worktree, how.run)) {
    throw stopToRepeat(landing, mergesText(work.handle))
  }
  how.say('Rebase on dev')
  changeBranchOrStop(landing, 'rebase', () => {
    how.run(['rebase', '--no-autostash', '--no-update-refs', DEV_REF], worktree)
  })
}

function mergeDevIntoBranch(landing: Landing): void {
  const { work, worktree, how } = landing
  const { handle } = work
  if (isAncestor({ ancestor: ORIGIN_DEV_REF, of: branchRef(handle) }, worktree, how.run)) {
    return
  }
  how.say('Merge dev of the origin into it')
  const message = `Merge branch 'dev' into ${handle}\n\nWork: ${handle}`
  changeBranchOrStop(landing, 'merge', () => {
    how.run(['merge', '--no-autostash', '-m', message, ORIGIN_DEV_REF], worktree)
  })
}

// A conflict is left as it stands
function changeBranchOrStop(landing: Landing, what: 'rebase' | 'merge', change: () => void): void {
  const { work, worktree, how } = landing
  try {
    change()
  } catch (error) {
    if (unfinishedIn(worktree, how.run) !== what) {
      throw stopToRepeat(landing, `git refuses the ${what}: ${wordsOfFailure(error)}`, error)
    }
    const conflicts = conflictedFilesIn(worktree, how.run)
    throw stopOf(landing, `${unfinishedText(work.handle, what)}. In conflict:${listOf(conflicts)}`, error)
  }
}

// The tip of the branch, once the gate has passed on what it holds
async function gatedTipOf(landing: Landing): Promise<string> {
  const { work, worktree, how } = landing
  if (!isTipGated(landing)) {
    await runGateOrStop(landing)
    commitWhatGateRewrote(landing)
  }
  if (!isTipGated(landing)) {
    throw stopToRepeat(landing, `yarn ${GATE} passed, but not on what the tip of its branch holds`)
  }
  return commitOf(branchRef(work.handle), worktree, how.run)
}

// By the events there are now: the gate records its own pass
function isTipGated({ context, work, worktree, how }: Landing): boolean {
  const tree = treeOf(branchRef(work.handle), worktree, how.run)
  return passOfTree(readEvents(context.mainCheckout), tree, GATE) !== undefined
}

async function runGateOrStop(landing: Landing): Promise<void> {
  const { context, work, worktree, how } = landing
  fs.mkdirSync(resolveWritable(context.mainCheckout, work.directory), { recursive: true })
  const log = resolveWritable(context.mainCheckout, `${work.directory}/${GATE_LOG_NAME}`)
  how.say(`yarn ${GATE}, its log: ${log}`)
  const { exitCode, output } = await how.runYarn([GATE, '--no-color'], worktree, log)
  if (exitCode !== 0) {
    const last = output.trimEnd().split(/\r?\n/).slice(-GATE_LOG_LINES_SHOWN).join('\n')
    const next = 'A sub agent mends it and commits that, with what the gate rewrote in the worktree'
    throw stopToRepeat(landing, `yarn ${GATE} failed. ${next}. The end of ${log}:\n${last}`)
  }
}

// The worktree was clean before the gate, so all there is comes from it
function commitWhatGateRewrote(landing: Landing): void {
  const { work, worktree, how } = landing
  if (uncommittedFilesIn(worktree, how.run).length === 0) {
    return
  }
  orStop(landing, 'what the gate rewrote is not committed', () => {
    how.run(['add', '--all'], worktree)
    const lines = `Work: ${work.handle}\nSubtask: none`
    how.run(['commit', '-m', 'chore: what the gate rewrote', '-m', lines], worktree)
  })
}

// Also installs there. The main checkout may have changed branch while the gate
// ran
async function bringDevTo(landing: Landing, commit: string): Promise<void> {
  const { context, how } = landing
  const { mainCheckout } = context
  stopWhen(landing, mainBranchRefusal(mainBranchOf(landing)))
  how.say('Fast-forward dev')
  orStop(landing, 'dev of the main checkout is not moved', () => {
    fastForward(mainCheckout, commit, how.run)
  })
  const { exitCode, output } = await how.runYarn(['install', '--immutable'], mainCheckout)
  if (exitCode !== 0) {
    how.say(`yarn install failed in the main checkout, run it there by hand:\n${output}`)
  }
}

function pushDev(landing: Landing, tip: string): void {
  const { context, how } = landing
  const { mainCheckout } = context
  if (commitOf(DEV_REF, mainCheckout, how.run) !== tip) {
    throw stopToRepeat(landing, DEV_MOVED)
  }
  how.say('Push dev')
  pushOrStop(landing, 'dev', () => {
    // The commit, not the branch, which may get another at any moment
    how.run(['push', 'origin', `${tip}:${DEV_REF}`], mainCheckout)
  })
}

function pushBranch(landing: Landing): void {
  const { work, worktree, how } = landing
  const ref = branchRef(work.handle)
  how.say('Push its branch')
  pushOrStop(landing, work.handle, () => {
    how.run(['push', '--set-upstream', 'origin', `${ref}:${ref}`], worktree)
  })
}

function pushOrStop(landing: Landing, branch: string, push: () => void): void {
  try {
    push()
  } catch (error) {
    fetchOriginOrStop(landing)
    const refs = { of: `refs/remotes/origin/${branch}`, lackedBy: branchRef(branch) }
    const held = originHolds(landing, refs)
    throw stopToRepeat(landing, `${branch} is not pushed: ${wordsOfFailure(error)}${held}`, error)
  }
}

function originHolds(landing: Landing, refs: { readonly of: string; readonly lackedBy: string }): string {
  const { context, how } = landing
  const isOnOrigin = how.run(['for-each-ref', '--format=%(refname)', refs.of], context.mainCheckout).trim() !== ''
  const held = isOnOrigin ? commitsOf(landing, refs) : []
  return held.length > 0 ? `\nThe origin holds, to be pulled as /push says:${listOf(held)}` : ''
}

function recordLanded({ context, work }: Landing, head: string): void {
  appendEvents(context.mainCheckout, [{ type: 'work-landed', by: context.by, work: work.handle, head }])
}

async function removeWorktreeAndBranch(landing: Landing, isReviewed: boolean): Promise<void> {
  const { context, work, how } = landing
  const { mainCheckout } = context
  requireAllInDev(landing)
  how.say('Remove its worktree and its branch')
  try {
    await removeWorktreeAndLeftovers(mainCheckout, work.handle, how)
  } catch (error) {
    throw stopToRepeat(landing, `it is in dev, but its worktree is not removed: ${wordsOfFailure(error)}`, error)
  }
  orStop(landing, 'it is in dev, but its branch is not deleted', () => {
    deleteBranch(mainCheckout, work.handle, how.run)
  })
  if (isReviewed) {
    deleteLandedOriginBranch(landing)
  }
}

// Asked here, as git deletes a pushed branch, and a worktree on no branch,
// without a word of the commits that are in no other
function requireAllInDev(landing: Landing): void {
  const { context, work, worktree, how } = landing
  const { mainCheckout } = context
  const lacked = [
    ...(hasBranch(mainCheckout, work.handle, how.run)
      ? commitsOf(landing, { of: branchRef(work.handle), lackedBy: DEV_REF })
      : []),
    ...(isWorktree(mainCheckout, work.handle, how.run)
      ? commitsLackedBy({ of: 'HEAD', lackedBy: DEV_REF }, worktree, how.run)
      : []),
  ]
  if (lacked.length > 0) {
    throw stopToRepeat(landing, `dev lacks commits of its branch or its worktree:${listOf([...new Set(lacked)])}`)
  }
}

function deleteLandedOriginBranch(landing: Landing): void {
  const { context, work, how } = landing
  const { mainCheckout } = context
  orStop(landing, 'it is in dev, but its branch on the origin is not deleted', () => {
    const tip = originTipOf(mainCheckout, work.handle, how.run)
    if (!tip) {
      return
    }
    fetchOrigin(mainCheckout, how.run)
    const lacked = commitsOf(landing, { of: tip, lackedBy: DEV_REF })
    if (lacked.length > 0) {
      throw new Error(`dev lacks commits of it:${listOf(lacked)}`)
    }
    deleteOriginBranch(mainCheckout, work.handle, how.run)
  })
}

function listOf(lines: readonly string[]): string {
  return lines
    .map((line) => {
      return `\n  ${line}`
    })
    .join('')
}

function stopOf({ work }: Landing, why: string, cause?: unknown): Error {
  return new Error(`${work.handle} is not landed: ${why}`, cause === undefined ? {} : { cause })
}

// A stop that is over once what it says is settled
function stopToRepeat(landing: Landing, why: string, cause?: unknown): Error {
  return stopOf(landing, `${why}\nThen yarn work land ${landing.work.handle} again`, cause)
}

function stopWhen(landing: Landing, refusal: string | undefined): void {
  if (refusal !== undefined) {
    throw stopOf(landing, refusal)
  }
}

// What git or gh refuses is a stop, in their words
function orStop<Result>(landing: Landing, what: string, step: () => Result): Result {
  try {
    return step()
  } catch (error) {
    throw stopToRepeat(landing, `${what}: ${wordsOfFailure(error)}`, error)
  }
}
