import type { Commit } from './commits'
import type { DefinedSubtask } from './workDefinition'
import type { DefinitionReading } from './workDefinition'
import type { SubtaskKind } from './workDefinition'
import type { WorkDefinition } from './workDefinition'
import type { WrittenEvent } from '../events/writtenEvent'
import { approvalOf } from './ownerApprovals'
import { passOnNewestCommit } from './gatePasses'

export type WorkStage =
  | { readonly kind: 'no-definition'; readonly problems: readonly string[] }
  | { readonly kind: 'plan' }
  /** The number of the open question of an owner review. */
  | { readonly kind: 'subtask'; readonly subtask: DefinedSubtask; readonly q?: number }
  | { readonly kind: 'ready-to-close' }
  | { readonly kind: 'closed' }

/** What says which subtasks of a work are done. */
export type DoneEvidence = {
  readonly handle: string
  /** Its commits, newest first, each with its subtask's number. */
  readonly commits: readonly Commit[]
  /** Every event: a gate's pass and an answer of the owner name no work. */
  readonly events: readonly WrittenEvent[]
}

/** What the stage of a work is computed from. */
export type StageEvidence = DoneEvidence & {
  readonly isClosed: boolean
  /** None when it has no spec. */
  readonly reading: DefinitionReading | undefined
  /** Whether a plan paper is in its folder. */
  readonly hasPlan: boolean
}

// When a subtask of a kind was done, or none; given when the one before it was
type DoneAt = (subtask: DefinedSubtask, evidence: DoneEvidence, before: string | undefined) => string | undefined

const NO_SPEC = 'it has no spec.md: yarn work open --spec moves its spec there'

/**
 * The stage of a work: the first of its plan and its subtasks not done, computed from its definition, its commits and
 * the events, and kept nowhere. A work of more than one build has a plan.
 *
 * - A build, a review, the tests and a browser check are done by a commit with its `Subtask: N`, or a `subtask-done`.
 * - The owner review by the owner's yes, which the tool asks for by itself.
 * - A gate by a pass of its gate, or of one that runs more, on the work's newest commit, after the subtask before it
 *   was done.
 */
export function workStage(evidence: StageEvidence): WorkStage {
  const { reading } = evidence
  if (evidence.isClosed) {
    return { kind: 'closed' }
  }
  if (!reading || 'problems' in reading) {
    return { kind: 'no-definition', problems: reading?.problems ?? [NO_SPEC] }
  }
  const { subtasks } = reading.definition
  if (isPlanOwed(reading.definition, evidence.hasPlan)) {
    return { kind: 'plan' }
  }
  const done = doneTimes(reading.definition, evidence)
  const subtask = subtasks.find((_, i) => {
    return done[i] === undefined
  })
  return subtask ? { kind: 'subtask', subtask, ...openQuestionOf(subtask, evidence) } : { kind: 'ready-to-close' }
}

function isPlanOwed(definition: WorkDefinition, hasPlan: boolean): boolean {
  const builds = definition.subtasks.filter((subtask) => {
    return subtask.kind === 'build'
  })
  return builds.length > 1 && !hasPlan
}

/** When each subtask of the definition was done, in its order; none for one that is not. */
export function doneTimes(definition: WorkDefinition, evidence: DoneEvidence): (string | undefined)[] {
  let before: string | undefined = ''
  return definition.subtasks.map((subtask) => {
    const at = DONE_AT_OF_KIND[subtask.kind](subtask, evidence, before)
    before = at
    return at
  })
}

// The last of the commits and marks that name it counts
const doneByCommitOrMark: DoneAt = (subtask, evidence) => {
  const commitTimes = evidence.commits.flatMap((commit) => {
    return commit.subtask === subtask.n ? [commit.at] : []
  })
  const markedTimes = evidence.events.flatMap((event) => {
    const isMarked = event.type === 'subtask-done' && event.work === evidence.handle && event.subtask === subtask.n
    return isMarked ? [event.at] : []
  })
  const times = [...commitTimes, ...markedTimes]
  return times.length > 0 ? times.reduce(later) : undefined
}

const DONE_AT_OF_KIND: Readonly<Record<SubtaskKind, DoneAt>> = {
  'build': doneByCommitOrMark,
  'review': doneByCommitOrMark,
  'tests': doneByCommitOrMark,
  'browser-check': doneByCommitOrMark,
  'owner-review': (_subtask, evidence) => {
    const review = approvalOf(evidence.events, evidence.handle, 'review')
    return review.kind === 'approved' ? review.at : undefined
  },
  'gate': (subtask, evidence, before) => {
    const asked = { gate: subtask.gate ?? 'prepush', since: before ?? '' }
    return before === undefined ? undefined : passOnNewestCommit(evidence.commits, evidence.events, asked)?.at
  },
}

function openQuestionOf(subtask: DefinedSubtask, evidence: DoneEvidence): { readonly q?: number } {
  if (subtask.kind !== 'owner-review') {
    return {}
  }
  const state = approvalOf(evidence.events, evidence.handle, 'review')
  return state.kind === 'open' && state.q !== undefined ? { q: state.q } : {}
}

// ISO times of one shape sort as texts
function later(a: string, b: string): string {
  return a > b ? a : b
}

/** What the work owes next, in a line: the subtask, and how it is done. */
export function owedNext(stage: WorkStage, handle: string): string {
  switch (stage.kind) {
    case 'no-definition': {
      return `a definition, the subtasks of its spec: ${stage.problems.join('; ')}`
    }
    case 'plan': {
      return `a plan, of what more than one build depends on, by a sub agent whose brief begins Work: ${handle}.plan, into its folder`
    }
    case 'subtask': {
      return owedSubtask(stage, handle)
    }
    case 'ready-to-close': {
      return `to be closed: yarn work close ${handle}`
    }
    case 'closed': {
      return 'nothing: it is closed'
    }
  }
}

function owedSubtask(stage: Extract<WorkStage, { readonly kind: 'subtask' }>, handle: string): string {
  const { n, title, kind, model, gate } = stage.subtask
  const named = `subtask ${n} (${kind}), ${title}`
  if (kind === 'owner-review') {
    return stage.q === undefined
      ? `${named}: the owner's review, asked again once the changes asked for are committed`
      : `${named}: the owner's review (Q${stage.q})`
  }
  if (kind === 'gate') {
    return `${named}: yarn ${gate ?? 'prepush'} passing on its newest commit, after subtask ${n - 1}`
  }
  const agent = `a sub agent${model ? ` on ${model}` : ''} whose brief begins Work: ${handle}.subtask-${n}`
  return `${named}: ${agent}, and a commit that ends with Work: ${handle} and Subtask: ${n} (or yarn work event subtask-done when it commits nothing)`
}
