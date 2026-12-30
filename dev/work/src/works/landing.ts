import type { Gate } from '../events/writtenEvent'
import type { Unfinished } from '../git/worktrees'
import type { WorkDefinition } from './workDefinition'
import type { WorkStage } from './workStage'
import type { WorkSubtask } from './workSubtasks'
import type { WrittenEvent } from '../events/writtenEvent'
import { WORK_APP_DIRECTORIES } from '@bemoje/devkit/src/repo/config/WORK_APP_DIRECTORIES'
import { DEV_REF } from '../git/branches'
import { owedNext } from './workStage'

const DEV_BRANCH = 'dev'

/** What decides whether a work may land. */
export type LandFacts = {
  readonly handle: string
  readonly stage: WorkStage
  readonly subtasks: readonly Pick<WorkSubtask, 'kind' | 'state'>[]
  /** Its agents that are running, each by its role and ID. */
  readonly running: readonly string[]
  /** The gate that is running in its worktree. */
  readonly gate?: Gate
  readonly hasBranch: boolean
  /** None when it is gone. */
  readonly worktree?: {
    /** Empty for none. */
    readonly branch: string
    readonly unfinished?: Unfinished
    readonly uncommitted: readonly string[]
  }
  /** The branch the main checkout is on, empty for none; not given where it does not matter. */
  readonly mainBranch?: string
  /** The commits of dev that the origin holds and the local dev lacks, once they are known. */
  readonly missing?: readonly string[]
}

/** Why a work may not land now, the first reason that holds, with what to do; none when it may. Its gates are not asked. */
export function landRefusal(facts: LandFacts): string | undefined {
  return (
    standingRefusal(facts) ??
    runningRefusal(facts.running) ??
    gateRefusal(facts.gate) ??
    owedRefusal(facts) ??
    branchRefusal(facts) ??
    worktreeRefusal(facts) ??
    mainBranchRefusal(facts.mainBranch) ??
    missingRefusal(facts.missing)
  )
}

/** Why a work whose pull request is merged may not be taken into the local dev now; none when it may. */
export function mergedRefusal(
  facts: Pick<LandFacts, 'handle' | 'running' | 'hasBranch' | 'mainBranch'>
): string | undefined {
  return runningRefusal(facts.running) ?? goneBranchRefusal(facts) ?? mainBranchRefusal(facts.mainBranch)
}

/** Why the main checkout may not be brought to a work now: the branch it is on, empty for none, is not dev. */
export function mainBranchRefusal(mainBranch: string | undefined): string | undefined {
  return mainBranch === undefined || mainBranch === DEV_BRANCH
    ? undefined
    : `the main checkout is on ${mainBranch || 'no branch'}, not on ${DEV_BRANCH}`
}

/**
 * Whether a work is in the dev of the origin, and only its worktree, its branch and its close are left. A commit made
 * on its branch after it landed is one more to land.
 */
export function isLanded(
  events: readonly WrittenEvent[],
  handle: string,
  /** Whether its branch is gone, is in the local dev, or has a commit that dev lacks. */
  branch: 'gone' | 'in-dev' | 'ahead'
): boolean {
  const isRecorded = events.some((event) => {
    return event.type === 'work-landed' && event.work === handle
  })
  return isRecorded && branch !== 'ahead'
}

/** Whether the owner reviews the work, and so merges its pull request. */
export function hasOwnerReview(definition: WorkDefinition | undefined): boolean {
  return (definition?.subtasks ?? []).some((subtask) => {
    return subtask.kind === 'owner-review'
  })
}

function standingRefusal({ stage, handle }: LandFacts): string | undefined {
  return stage.kind === 'on-hold' || stage.kind === 'no-definition' ? owes(stage, handle) : undefined
}

function runningRefusal(running: readonly string[]): string | undefined {
  return running.length > 0
    ? `its agent ${running.join(', ')} is running: land it once its agent reported`
    : undefined
}

// As that of another landing of it
function gateRefusal(gate: Gate | undefined): string | undefined {
  return gate && `yarn ${gate} is running in its worktree: land it once that has ended`
}

// The stage may be a gate that comes before the subtask not done
function owedRefusal({ subtasks, stage, handle }: LandFacts): string | undefined {
  const isOwed = subtasks.some((subtask) => {
    return subtask.kind !== 'gate' && subtask.state !== 'done'
  })
  return isOwed ? owes(stage, handle) : undefined
}

function owes(stage: WorkStage, handle: string): string {
  return `it owes ${owedNext(stage, handle)}`
}

function goneBranchRefusal({ hasBranch, handle }: Pick<LandFacts, 'handle' | 'hasBranch'>): string | undefined {
  return hasBranch ? undefined : `its branch is gone: yarn work close ${handle} closes it`
}

function branchRefusal(facts: LandFacts): string | undefined {
  const worktree = worktreeNameOf(facts.handle)
  const makesItAgain = `git worktree prune && git worktree add ${worktree} ${facts.handle} && (cd ${worktree} && yarn install)`
  return (
    goneBranchRefusal(facts) ??
    (facts.worktree ? undefined : `its worktree is gone. Make it again: ${makesItAgain}`)
  )
}

function worktreeRefusal({ worktree, handle }: LandFacts): string | undefined {
  if (!worktree) {
    return undefined
  }
  const { branch, unfinished, uncommitted } = worktree
  if (unfinished) {
    return unfinishedText(handle, unfinished)
  }
  if (branch !== handle) {
    return `its worktree is on ${branch || 'no branch'}, not on ${handle}: git switch ${handle} in ${worktreeNameOf(handle)}`
  }
  return uncommitted.length > 0
    ? `${worktreeNameOf(handle)} is not clean: commit these, or take them out:\n  ${uncommitted.join('\n  ')}`
    : undefined
}

const HOW_TO_END: Readonly<Record<Unfinished, string>> = {
  rebase: 'git add of each file, then git -c core.editor=true rebase --continue',
  merge: 'git add of each file, then git commit --no-edit',
}

/** That a rebase or a merge of a work is left unfinished in its worktree, and who ends it, how. */
export function unfinishedText(handle: string, unfinished: Unfinished): string {
  return `a ${unfinished} is unfinished in ${worktreeNameOf(handle)}: a sub agent whose brief begins Work: ${handle}.${unfinished} resolves it, and ends it with ${HOW_TO_END[unfinished]}. Then yarn work land ${handle} again`
}

/** That the branch of a work holds merge commits, which a rebase leaves out, and who brings dev in, how. */
export function mergesText(handle: string): string {
  return `its branch holds merge commits, and a rebase would lose what they changed: a sub agent whose brief begins Work: ${handle}.merge runs git merge ${DEV_REF} in ${worktreeNameOf(handle)}, and resolves it by what both sides mean`
}

// From the main checkout
function worktreeNameOf(handle: string): string {
  return `${WORK_APP_DIRECTORIES.worktrees}/${handle}`
}

function missingRefusal(missing: readonly string[] = []): string | undefined {
  return missing.length > 0
    ? `the origin holds commits of dev that the local dev lacks: pull them, as /push says:\n  ${missing.join('\n  ')}`
    : undefined
}
