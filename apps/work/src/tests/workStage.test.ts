import type { Commit } from '../works/commits'
import type { WorkStage } from '../works/workStage'
import type { StageEvidence } from '../works/workStage'
import type { WrittenEvent } from '../events/writtenEvent'
import { approvalOf } from '../works/ownerApprovals'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { owedNext } from '../works/workStage'
import { workCommit } from './helpers/fixtures'
import { workStage } from '../works/workStage'
import { readDefinition } from '../works/workDefinition'
import { storedEvent } from './helpers/fixtures'

const WORK = 'w-1-a-work'
const EARLY = '2026-12-01T10:00:00.000Z'
const LATE = '2026-12-01T12:00:00.000Z'
const AFTER = '2026-12-01T13:00:00.000Z'

/** A plan with `count` subtasks of one model each, and the reviews it is given. */
function planOf(count: number, reviews: { claude?: boolean; owner?: boolean } = {}): string {
  const subtasks = Array.from({ length: count }, (_, i) => {
    return i === 0 ? '### Task 1: One (opus)' : `### Task ${i + 1}: T${i + 1} (sonnet, split: scope)`
  })
  return [
    `- Claude review: ${reviews.claude ? 'yes' : 'no'}`,
    `- Owner review: ${reviews.owner ? 'yes' : 'no'}`,
    ...subtasks,
  ].join('\n')
}

function evidenceOf(plan: string, rest: Partial<StageEvidence> = {}): StageEvidence {
  return { work: WORK, isClosed: false, reading: readDefinition(plan), commits: [], events: [], ...rest }
}

function commitOf(subtask: Commit['subtask'], at = EARLY): Commit {
  return { ...workCommit(`c${String(subtask)}`, subtask), at }
}

let eventCount = 0
function eventOf(type: string, at: string, body: object = {}): WrittenEvent {
  eventCount += 1
  return storedEvent(`${eventCount}-aaaaaaaa`, at, { type, ...body })
}

const gatePassed = (gate: string, at: string) => {
  return eventOf('gate-passed', at, { gate, head: 'abc' })
}
const asked = (id: string, approval: string, q?: number, work = WORK) => {
  return storedEvent(id, EARLY, { type: 'awaiting-owner', work, approval, question: '?', options: [], q })
}
const settled = (event: string, answer: string, at = LATE, how = 'answered') => {
  return eventOf('settled', at, { event, how, answer })
}

describe(workStage.name, () => {
  it('should be closed for a closed work, else no-definition with the problems of its plan, or that it has none', () => {
    expect(workStage(evidenceOf(planOf(1), { isClosed: true })).kind).toBe('closed')
    expect(workStage(evidenceOf('', { reading: undefined }))).toEqual({
      kind: 'no-definition',
      problems: ['it has no plan paper: yarn work open writes one'],
    })
    expect(workStage(evidenceOf('### Task 1: A'))).toEqual({
      kind: 'no-definition',
      problems: ['subtask 1 has no model: its line ends (<model>)'],
    })
  })

  it('should go through the subtasks in order, each done by its Task: N commit or a task-done', () => {
    const plan = planOf(3)
    const stageOf = (rest: Partial<StageEvidence>): WorkStage => {
      return workStage(evidenceOf(plan, rest))
    }
    expect(stageOf({})).toMatchObject({ kind: 'subtask', subtask: { n: 1 } })
    expect(stageOf({ commits: [commitOf(1)] })).toMatchObject({ kind: 'subtask', subtask: { n: 2 } })
    const subtaskDone = eventOf('task-done', EARLY, { work: WORK, task: 2, why: 'no change' })
    expect(stageOf({ commits: [commitOf(1)], events: [subtaskDone] })).toMatchObject({
      kind: 'subtask',
      subtask: { n: 3 },
    })
    expect(stageOf({ commits: [commitOf(1), commitOf(3)], events: [subtaskDone] })).toEqual({ kind: 'tests' })
    const ofOtherWork = eventOf('task-done', EARLY, { work: 'w-2-other', task: 1, why: 'x' })
    expect(stageOf({ events: [ofOtherWork] })).toMatchObject({ kind: 'subtask', subtask: { n: 1 } })
    expect(stageOf({ commits: [commitOf('none')] })).toMatchObject({ kind: 'subtask', subtask: { n: 1 } })
  })

  it("should wait for the owner's yes to a plan of four subtasks, not of three, and go to subtask 1 once given", () => {
    expect(workStage(evidenceOf(planOf(3)))).toMatchObject({ kind: 'subtask' })
    expect(workStage(evidenceOf(planOf(4)))).toEqual({ kind: 'plan-approval' })
    const question = asked('q-1', 'plan', 7)
    expect(workStage(evidenceOf(planOf(4), { events: [question] }))).toEqual({ kind: 'plan-approval', q: 7 })
    const yes = settled('q-1', 'Yes, go on')
    expect(workStage(evidenceOf(planOf(4), { events: [question, yes] }))).toMatchObject({
      kind: 'subtask',
      subtask: { n: 1 },
    })
  })

  it('should be the review after the last subtask when one is defined, done by Task: review or a task-done, and the tests right after the last subtask when none is', () => {
    const done = [commitOf(1)]
    expect(workStage(evidenceOf(planOf(1, { claude: true }), { commits: done }))).toEqual({ kind: 'review' })
    expect(workStage(evidenceOf(planOf(1), { commits: done }))).toEqual({ kind: 'tests' })
    const reviewed = [...done, commitOf('review')]
    expect(workStage(evidenceOf(planOf(1, { claude: true }), { commits: reviewed }))).toEqual({ kind: 'tests' })
    const reviewDone = eventOf('task-done', EARLY, { work: WORK, step: 'review', why: 'nothing to change' })
    expect(workStage(evidenceOf(planOf(1, { claude: true }), { commits: done, events: [reviewDone] }))).toEqual({
      kind: 'tests',
    })
  })

  it('should be the owner review after the Claude review, with its open question, until the owner says yes, also after an answer of changes', () => {
    const plan = planOf(1, { claude: true, owner: true })
    const commits = [commitOf(1)]
    expect(workStage(evidenceOf(plan, { commits }))).toEqual({ kind: 'review' })
    const reviewed = [...commits, commitOf('review')]
    expect(workStage(evidenceOf(plan, { commits: reviewed }))).toEqual({ kind: 'owner-review' })
    const first = asked('q-1', 'review', 8)
    expect(workStage(evidenceOf(plan, { commits: reviewed, events: [first] }))).toEqual({
      kind: 'owner-review',
      q: 8,
    })
    const changes = settled('q-1', 'Q8 change the names')
    expect(workStage(evidenceOf(plan, { commits: reviewed, events: [first, changes] }))).toEqual({
      kind: 'owner-review',
    })
    const again = asked('q-2', 'review', 9)
    expect(workStage(evidenceOf(plan, { commits: reviewed, events: [first, changes, again] }))).toEqual({
      kind: 'owner-review',
      q: 9,
    })
    const yes = settled('q-2', 'yes')
    expect(workStage(evidenceOf(plan, { commits: reviewed, events: [first, changes, again, yes] }))).toEqual({
      kind: 'tests',
    })
  })

  it('should be ready to close only with a Task: tests commit or task-done and a prepush or prepublish that passed after the stage before ended, not a precommit', () => {
    const plan = planOf(1)
    const testsCommit = commitOf('tests', AFTER)
    const stageOf = (events: WrittenEvent[], commits = [commitOf(1), testsCommit]) => {
      return workStage(evidenceOf(plan, { commits, events })).kind
    }
    expect(stageOf([])).toBe('tests')
    expect(stageOf([gatePassed('precommit', LATE)])).toBe('tests')
    expect(stageOf([gatePassed('prepush', EARLY)])).toBe('tests')
    expect(stageOf([gatePassed('prepush', LATE)], [commitOf(1)])).toBe('tests')
    expect(stageOf([gatePassed('prepush', LATE)])).toBe('ready-to-close')
    expect(stageOf([gatePassed('prepublish', LATE)])).toBe('ready-to-close')
    const testsDone = eventOf('task-done', AFTER, { work: WORK, step: 'tests', why: 'x' })
    expect(stageOf([gatePassed('prepush', LATE), testsDone], [commitOf(1)])).toBe('ready-to-close')
  })
})

describe(owedNext.name, () => {
  it('should say for each stage what is owed and how, with the role of the brief for a step and the question for an approval', () => {
    const subtask = { n: 2, title: 'Second', model: 'sonnet', split: 'scope' } as const
    const owed = (stage: WorkStage) => {
      return owedNext(stage, WORK)
    }
    expect(owed({ kind: 'no-definition', problems: ['a', 'b'] })).toBe('a definition, the head of its plan: a; b')
    expect(owed({ kind: 'plan-approval', q: 4 })).toContain('(Q4)')
    expect(owed({ kind: 'plan-approval' })).toContain('asked again')
    expect(owed({ kind: 'subtask', subtask })).toBe(
      `subtask 2, Second: a sub agent on sonnet whose brief begins Work: ${WORK}.task-2`
    )
    expect(owed({ kind: 'review' })).toContain(`Work: ${WORK}.review`)
    expect(owed({ kind: 'owner-review', q: 5 })).toBe("the owner's review (Q5)")
    expect(owed({ kind: 'owner-review' })).toContain('asked again')
    expect(owed({ kind: 'tests' })).toContain(`Work: ${WORK}.tests`)
    expect(owed({ kind: 'ready-to-close' })).toBe(`to be closed: yarn work close --work ${WORK}`)
    expect(owed({ kind: 'closed' })).toBe('nothing: it is closed')
  })
})

describe(approvalOf.name, () => {
  it('should be unasked, open with its number, approved by an answer that begins with yes in any case, refused by any other or a settling that is no answer', () => {
    expect(approvalOf([], WORK, 'plan')).toEqual({ kind: 'unasked' })
    expect(approvalOf([asked('q-1', 'plan', 3)], WORK, 'plan')).toEqual({ kind: 'open', q: 3 })
    expect(approvalOf([asked('q-1', 'plan')], WORK, 'plan')).toEqual({ kind: 'open' })
    for (const answer of ['yes', 'YES, go', '  Yes.']) {
      expect(approvalOf([asked('q-1', 'plan'), settled('q-1', answer)], WORK, 'plan').kind, answer).toBe(
        'approved'
      )
    }
    for (const answer of ['no', 'yesterday', 'not yes', 'Q3 yes', '']) {
      expect(approvalOf([asked('q-1', 'plan'), settled('q-1', answer)], WORK, 'plan').kind, answer).toBe('refused')
    }
    expect(approvalOf([asked('q-1', 'plan'), settled('q-1', 'yes', LATE, 'dropped')], WORK, 'plan')).toEqual({
      kind: 'refused',
      at: LATE,
    })
    expect(approvalOf([asked('q-1', 'plan'), settled('q-1', 'yes')], WORK, 'plan')).toEqual({
      kind: 'approved',
      at: LATE,
    })
  })

  it('should go by the newest question of that approval of that work only', () => {
    const events = [
      asked('q-1', 'plan', 1),
      settled('q-1', 'yes'),
      asked('q-2', 'plan', 2),
      asked('q-3', 'review', 3),
      asked('q-4', 'plan', 4, 'w-2-other'),
      settled('q-4', 'yes'),
    ]
    expect(approvalOf(events, WORK, 'plan')).toEqual({ kind: 'open', q: 2 })
    expect(approvalOf(events, WORK, 'review')).toEqual({ kind: 'open', q: 3 })
    expect(approvalOf(events, 'w-2-other', 'plan').kind).toBe('approved')
    expect(approvalOf(events, 'w-9-none', 'plan')).toEqual({ kind: 'unasked' })
  })
})
