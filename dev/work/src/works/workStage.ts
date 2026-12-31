import type { Commit } from './commits'
import type { DefinedSubtask } from './workDefinition'
import type { Gate } from '../events/writtenEvent'
import type { GatePass } from './gatePasses'
import type { DefinitionReading } from './workDefinition'
import type { SubtaskKind } from './workDefinition'
import type { WorkDefinition } from './workDefinition'
import type { WrittenEvent } from '../events/writtenEvent'
import { SHORT_SHA_LENGTH } from './commits'
import { approvalOf } from './ownerApprovals'
import { holdOf } from './holds'
import { onHoldWords } from './holds'
import { lastPassOf } from './gatePasses'
import { withoutTreePasses } from './treelessPasses'

export type WorkStage =
  /** Held, until what. */
  | { readonly kind: 'on-hold'; readonly until: string }
  | { readonly kind: 'no-definition'; readonly problems: readonly string[] }
  | { readonly kind: 'plan' }
  | {
      readonly kind: 'subtask'
      readonly subtask: DefinedSubtask
      /** The number of the open question of an owner review. */
      readonly q?: number
      /** The sha of the commit a gate waits on. */
      readonly newest?: string
      /** Of a gate with none but gates after it: the landing runs it. */
      readonly isRunByLanding?: true
    }
  | { readonly kind: 'ready-to-land' }
  | { readonly kind: 'closed' }

/** What says which subtasks of a work are done. */
export type DoneEvidence = {
  readonly handle: string
  /** Its commits, newest first, each with its subtask's number. */
  readonly commits: readonly Commit[]
  /** The commit at the tip of its branch; none when it has no branch. */
  readonly tip?: Commit
  /** The commit that was at the tip of its branch, now gone, when it was merged. */
  readonly mergedTip?: Commit
  /** Every event: a gate's pass and an answer of the owner name no work. */
  readonly events: readonly WrittenEvent[]
}

/** What the stage of a work is computed from. */
export type StageEvidence = DoneEvidence & {
  readonly isClosed: boolean
  /** None when it has no spec. */
  readonly reading: DefinitionReading | undefined
  /** Whether a plan paper is in its directory. */
  readonly hasPlan: boolean
}

// When a subtask of a kind was done, or none; given when the one before it was
type DoneAt = (subtask: DefinedSubtask, evidence: DoneEvidence, before: string | undefined) => string | undefined

const NO_SPEC = 'it has no spec.md: yarn work open puts its spec there'

/**
 * The stage of a work: the first of its plan and its subtasks not done, computed from its definition, its commits and
 * the events, and kept nowhere. A work of more than one build has a plan before its first subtask: a build added later
 * owes none. A held work is on hold in place of it.
 *
 * - A build, a review, the tests and a browser check are done by a commit with its `Subtask: N`, or a `subtask-done`.
 * - The owner review by the owner's yes, which the tool asks for by itself.
 * - A gate by a pass of its gate, or of one that runs more, on the work's newest commit, after the subtask before it
 *   was done. The newest commit is the tip of its branch, there or merged, else of its commits; of a gate with
 *   subtasks after it, the newest that is of none of those.
 */
export function workStage(evidence: StageEvidence): WorkStage {
  const { reading } = evidence
  if (evidence.isClosed) {
    return { kind: 'closed' }
  }
  const hold = holdOf(evidence.events, evidence.handle)
  if (hold) {
    return { kind: 'on-hold', until: hold.until }
  }
  if (!reading || 'problems' in reading) {
    return { kind: 'no-definition', problems: reading?.problems ?? [NO_SPEC] }
  }
  const { definition } = reading
  const done = doneTimes(definition, evidence)
  const isAnyDone = done.some((at) => {
    return at !== undefined
  })
  if (!isAnyDone && isPlanOwed(definition, { hasPlan: evidence.hasPlan })) {
    return { kind: 'plan' }
  }
  const subtask = definition.subtasks.find((_, i) => {
    return done[i] === undefined
  })
  return subtask
    ? {
        kind: 'subtask',
        subtask,
        ...openQuestionOf(subtask, evidence),
        ...newestToGate(subtask, evidence),
        ...(isRunByLanding(subtask, definition) ? { isRunByLanding: true } : {}),
      }
    : { kind: 'ready-to-land' }
}

function isRunByLanding(subtask: DefinedSubtask, definition: WorkDefinition): boolean {
  return definition.subtasks.every((one) => {
    return one.n < subtask.n || one.kind === 'gate'
  })
}

function isPlanOwed(definition: WorkDefinition, { hasPlan }: { hasPlan: boolean }): boolean {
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
    return before === undefined ? undefined : passOnNewestCommit(evidence, { subtask, since: before })?.at
  },
}

// The newest pass of a gate on the newest commit of a work. A pass with no tree
// is, once the branch is gone, of the newest commit that names the work.
function passOnNewestCommit(
  evidence: DoneEvidence,
  of: { readonly subtask: DefinedSubtask; readonly since: string }
): GatePass | undefined {
  const { tip, commits, events } = evidence
  const asked: { readonly gate: Gate; readonly since: string } = {
    gate: of.subtask.gate ?? 'prepush',
    since: of.since,
  }
  const newestNamed = tip ? [] : commits.slice(0, 1)
  return (
    lastPassOf(commitsToGate(of.subtask, evidence), events, asked) ??
    lastPassOf(newestNamed, withoutTreePasses(events), asked)
  )
}

// The commits a pass of a gate may be on, the newest first: the newest of the
// work. One of a subtask after the gate came once it had passed, and so did a
// merge made for that one: then the newest before those, and any such merge.
function commitsToGate(gate: DefinedSubtask, evidence: DoneEvidence): Commit[] {
  const newest = newestCommitOf(evidence)
  if (!newest || !isOfLaterSubtask(newest, gate)) {
    return newest ? [newest] : []
  }
  const newestIndex = evidence.commits.findIndex((commit) => {
    return commit.sha === newest.sha
  })
  const earlier = evidence.commits.slice(newestIndex + 1).filter((commit) => {
    return !isOfLaterSubtask(commit, gate)
  })
  const newestOfWork = earlier.findIndex((commit) => {
    return !commit.merge
  })
  return newestOfWork === -1 ? earlier : earlier.slice(0, newestOfWork + 1)
}

function isOfLaterSubtask(commit: Commit, gate: DefinedSubtask): boolean {
  return typeof commit.subtask === 'number' && commit.subtask > gate.n
}

function openQuestionOf(subtask: DefinedSubtask, evidence: DoneEvidence): { readonly q?: number } {
  if (subtask.kind !== 'owner-review') {
    return {}
  }
  const state = approvalOf(evidence.events, evidence.handle, 'review')
  return state.kind === 'open' && state.q !== undefined ? { q: state.q } : {}
}

function newestToGate(subtask: DefinedSubtask, evidence: DoneEvidence): { readonly newest?: string } {
  const [newest] = subtask.kind === 'gate' ? commitsToGate(subtask, evidence) : []
  return newest ? { newest: newest.sha } : {}
}

// The commit that holds all of a work: the tip of its branch, there or merged,
// else the newest that names it
function newestCommitOf(evidence: DoneEvidence): Commit | undefined {
  return evidence.tip ?? evidence.mergedTip ?? evidence.commits[0]
}

// ISO times of one shape sort as texts
function later(a: string, b: string): string {
  return a > b ? a : b
}

/** What the work owes next, in a line: the subtask, and how it is done. */
export function owedNext(stage: WorkStage, handle: string): string {
  switch (stage.kind) {
    case 'on-hold': {
      return `to be started: ${onHoldWords(handle, stage.until)}`
    }
    case 'no-definition': {
      return `a definition, the subtasks of its spec: ${stage.problems.join('; ')}`
    }
    case 'plan': {
      return `a plan, of what more than one build depends on, by a sub agent whose brief begins Work: ${handle}.plan, into its directory`
    }
    case 'subtask': {
      return owedSubtask(stage, handle)
    }
    case 'ready-to-land': {
      return `to be landed: yarn work land ${handle}`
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
    const newest = stage.newest ? ` ${stage.newest.slice(0, SHORT_SHA_LENGTH)}` : ''
    const pass = `yarn ${gate ?? 'prepush'} passing on its newest commit${newest}`
    return stage.isRunByLanding
      ? `${named}: ${pass}, which yarn work land ${handle} runs before it lands it`
      : `${named}: ${pass}${n > 1 ? `, after subtask ${n - 1}` : ''}`
  }
  const agent = `a sub agent${model ? ` on ${model}` : ''} whose brief begins Work: ${handle}.subtask-${n}`
  return `${named}: ${agent}, and a commit that ends with Work: ${handle} and Subtask: ${n} (or yarn work event subtask-done when it commits nothing)`
}
