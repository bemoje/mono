/**
 * Where a piece of work stands, computed from its definition (./pieceDefinition.ts), its commits and the events, and
 * kept nowhere: the owner's yes to a plan of more than three tasks, then each task in turn, the Claude review and the
 * owner review when the definition has them, the tests, then ready to close.
 *
 * - A task is done by a commit with its `Task: N`, or a `task-done` of it; the review likewise by `Task: review`.
 * - The tests by `Task: tests` (or a `task-done` of them) and a `yarn prepush` (or `yarn prepublish`) that passed after
 *   the stage before them ended: a gate passes on the working tree, before the commit.
 */
import type { AfterTaskStep } from '../events/workEvent'
import type { ApprovalState } from './ownerApprovals'
import type { DefinedTask } from './pieceDefinition'
import type { DefinitionReading } from './pieceDefinition'
import type { PieceCommit } from './commits'
import type { WorkEvent } from '../events/workEvent'
import { approvalOf } from './ownerApprovals'

export type PieceStage =
  | { readonly kind: 'no-definition'; readonly problems: readonly string[] }
  | { readonly kind: 'plan-approval'; readonly q?: number }
  | { readonly kind: 'task'; readonly task: DefinedTask }
  | { readonly kind: 'review' }
  | { readonly kind: 'owner-review'; readonly q?: number }
  | { readonly kind: 'tests' }
  | { readonly kind: 'ready-to-close' }
  | { readonly kind: 'closed' }

/** What the stage of a piece is computed from. */
export type StageEvidence = {
  readonly work: string
  readonly isClosed: boolean
  /** None when it has no plan paper. */
  readonly reading: DefinitionReading | undefined
  /** Its commits, with the task a `commit-placed` gives one. */
  readonly commits: readonly PieceCommit[]
  /** Every event: a gate's pass names no piece. */
  readonly events: readonly WorkEvent[]
}

/** A plan of more tasks than this waits for the owner's yes. */
export const MAX_TASKS_WITHOUT_YES = 3
/** The gates that run the tests: `prepublish` is `prepush` with more. */
const TESTING_GATES: ReadonlySet<string> = new Set(['prepush', 'prepublish'])
const NO_PROBLEM_SAID = 'it has no plan paper: yarn work open writes one'

/** The stage of a piece: the first of its steps not done. */
export function pieceStage(evidence: StageEvidence): PieceStage {
  const { reading } = evidence
  if (evidence.isClosed) {
    return { kind: 'closed' }
  }
  if (!reading || 'problems' in reading) {
    return { kind: 'no-definition', problems: reading?.problems ?? [NO_PROBLEM_SAID] }
  }
  const { definition } = reading
  const plan = approvalOf(evidence.events, evidence.work, 'plan')
  if (definition.tasks.length > MAX_TASKS_WITHOUT_YES && plan.kind !== 'approved') {
    return { kind: 'plan-approval', ...openQuestionOf(plan) }
  }
  let endedAt = ''
  for (const task of definition.tasks) {
    const doneAt = doneAtOf(evidence, task.n)
    if (doneAt === undefined) {
      return { kind: 'task', task }
    }
    endedAt = later(endedAt, doneAt)
  }
  if (definition.claudeReview) {
    const doneAt = doneAtOf(evidence, 'review')
    if (doneAt === undefined) {
      return { kind: 'review' }
    }
    endedAt = later(endedAt, doneAt)
  }
  if (definition.ownerReview) {
    const review = approvalOf(evidence.events, evidence.work, 'review')
    if (review.kind !== 'approved') {
      return { kind: 'owner-review', ...openQuestionOf(review) }
    }
    endedAt = later(endedAt, review.at)
  }
  return areTestsDone(evidence, endedAt) ? { kind: 'ready-to-close' } : { kind: 'tests' }
}

/** Whether the tests are done: their commit or `task-done`, and a testing gate that passed after `stageBeforeEndedAt`. */
function areTestsDone(evidence: StageEvidence, stageBeforeEndedAt: string): boolean {
  const isGatePassed = evidence.events.some((event) => {
    return event.type === 'gate-passed' && TESTING_GATES.has(event.gate) && event.at > stageBeforeEndedAt
  })
  return isGatePassed && doneAtOf(evidence, 'tests') !== undefined
}

/** When a task or a step after them was last done, by a commit that names it or a `task-done`; none when it is not. */
function doneAtOf(evidence: StageEvidence, step: number | AfterTaskStep): string | undefined {
  const commitTimes = evidence.commits.flatMap((commit) => {
    return commit.task === step ? [commit.at] : []
  })
  const markedTimes = evidence.events.flatMap((event) => {
    const isMarked =
      event.type === 'task-done' && event.work === evidence.work && (event.task ?? event.step) === step
    return isMarked ? [event.at] : []
  })
  const times = [...commitTimes, ...markedTimes]
  return times.length > 0 ? times.reduce(later) : undefined
}

/** The number of the open question of an approval, when it is open and has one. */
function openQuestionOf(state: ApprovalState): { readonly q?: number } {
  return state.kind === 'open' && state.q !== undefined ? { q: state.q } : {}
}

/** The later of two ISO times of one shape, which sort as texts. */
function later(a: string, b: string): string {
  return a > b ? a : b
}

/** What the piece owes next, in a line: the step, and how it is done. */
export function owedNext(stage: PieceStage, work: string): string {
  switch (stage.kind) {
    case 'no-definition': {
      return `a definition, the head of its plan: ${stage.problems.join('; ')}`
    }
    case 'plan-approval': {
      const yes = `the owner's yes to a plan of more than ${MAX_TASKS_WITHOUT_YES} tasks`
      return stage.q === undefined
        ? `${yes}, asked again once its plan is changed as asked`
        : `${yes} (Q${stage.q})`
    }
    case 'task': {
      const { n, title, model } = stage.task
      return `task ${n}, ${title}: a sub agent on ${model} whose brief begins Work: ${work}.task-${n}`
    }
    case 'review': {
      return `the Claude review: a sub agent whose brief begins Work: ${work}.review`
    }
    case 'owner-review': {
      return stage.q === undefined
        ? "the owner's review, asked again once the changes asked for are committed"
        : `the owner's review (Q${stage.q})`
    }
    case 'tests': {
      return `the tests: every it.todo filled in, yarn prepush passing, a commit with Task: tests (Work: ${work}.tests)`
    }
    case 'ready-to-close': {
      return `to be closed: yarn work close --work ${work}`
    }
    case 'closed': {
      return 'nothing: it is closed'
    }
  }
}
