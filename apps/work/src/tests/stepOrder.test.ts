import type { PieceDefinition } from '../pieces/pieceDefinition'
import type { PieceStage } from '../pieces/pieceStage'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { stepOfRole } from '../pieces/stepOrder'
import { stepRefusal } from '../pieces/stepOrder'

const WORK = 'w-1-a-piece'

const first = { n: 1, title: 'One', model: 'opus' } as const
const second = { n: 2, title: 'Two', model: 'sonnet', split: 'scope' } as const
const definition: PieceDefinition = { claudeReview: false, ownerReview: false, tasks: [first, second] }

/** The refusal of a step of the piece at `stage`, asked on `model`. */
function refusalOf(
  step: NonNullable<ReturnType<typeof stepOfRole>>,
  stage: PieceStage,
  model?: string,
  of: PieceDefinition = definition
) {
  return stepRefusal(step, model ? { model } : {}, { work: WORK, stage, definition: of })
}

describe(stepOfRole.name, () => {
  it('should read task-N, tasks-N-M, review and tests as steps, and any other role as none', () => {
    expect(stepOfRole('task-1')).toEqual({ kind: 'task', n: 1 })
    expect(stepOfRole('task-12')).toEqual({ kind: 'task', n: 12 })
    expect(stepOfRole('tasks-1-2')).toEqual({ kind: 'tasks' })
    expect(stepOfRole('review')).toEqual({ kind: 'review' })
    expect(stepOfRole('tests')).toEqual({ kind: 'tests' })
    for (const role of ['', 'reader', 'task', 'task-', 'task-1-2', 'tasks-1', 'Review', 'design']) {
      expect(stepOfRole(role), role).toBeUndefined()
    }
  })
})

describe(stepRefusal.name, () => {
  it('should let the step through that is the stage now, a task only on the model its plan gives', () => {
    expect(refusalOf({ kind: 'task', n: 1 }, { kind: 'task', task: first }, 'opus')).toBeUndefined()
    expect(
      refusalOf({ kind: 'review' }, { kind: 'review' }, undefined, { ...definition, claudeReview: true })
    ).toBe(undefined)
    expect(refusalOf({ kind: 'tests' }, { kind: 'tests' })).toBeUndefined()
    expect(refusalOf({ kind: 'task', n: 1 }, { kind: 'task', task: first }, 'sonnet')).toBe(
      `task 1 of ${WORK} runs on opus, as its plan says, not sonnet: pass model "opus"`
    )
    expect(refusalOf({ kind: 'task', n: 1 }, { kind: 'task', task: first })).toContain('not the default')
  })

  it('should refuse a step of a piece with no definition, and say its problems', () => {
    const stage: PieceStage = { kind: 'no-definition', problems: ['no task', 'review says maybe'] }
    expect(refusalOf({ kind: 'task', n: 1 }, stage, 'opus')).toBe(
      `${WORK} has no definition (no task; review says maybe): write the head of its plan first`
    )
  })

  it('should refuse a task out of order: before the one ahead, done already, not of its definition, or while its plan waits for the owner', () => {
    const atFirst: PieceStage = { kind: 'task', task: first }
    const before = refusalOf({ kind: 'task', n: 2 }, atFirst, 'sonnet')
    expect(before).toContain(`${WORK} is not at task-2 now`)
    expect(before).toContain(`it owes task 1, One: a sub agent on opus whose brief begins Work: ${WORK}.task-1`)
    const atSecond: PieceStage = { kind: 'task', task: second }
    expect(refusalOf({ kind: 'task', n: 1 }, atSecond, 'opus')).toContain(`${WORK} is not at task-1 now`)
    expect(refusalOf({ kind: 'task', n: 3 }, atSecond, 'sonnet')).toContain('it has no task 3')
    const waiting: PieceStage = { kind: 'plan-approval', q: 4 }
    const whileWaiting = refusalOf({ kind: 'task', n: 1 }, waiting, 'opus')
    expect(whileWaiting).toContain(`${WORK} is not at task-1 now`)
    expect(whileWaiting).toContain('(Q4)')
  })

  it('should refuse a review that is not defined or not yet due, and the tests before the stages ahead of them', () => {
    const atTests: PieceStage = { kind: 'tests' }
    expect(refusalOf({ kind: 'review' }, atTests)).toContain('its definition has no Claude review')
    const reviewed = { ...definition, claudeReview: true }
    const notDue = refusalOf({ kind: 'review' }, { kind: 'task', task: second }, undefined, reviewed)
    expect(notDue).toContain(`${WORK} is not at review now`)
    expect(notDue).toContain('it owes task 2')
    expect(refusalOf({ kind: 'tests' }, { kind: 'review' }, undefined, reviewed)).toContain(
      `${WORK} is not at tests now`
    )
    expect(refusalOf({ kind: 'tests' }, { kind: 'owner-review', q: 3 })).toContain("the owner's review (Q3)")
    expect(refusalOf({ kind: 'tests' }, { kind: 'closed' })).toContain('nothing: it is closed')
  })

  it('should refuse tasks-N-M: one task a sub agent', () => {
    const refusal = `a sub agent does one task: its brief begins Work: ${WORK}.task-N`
    expect(refusalOf({ kind: 'tasks' }, { kind: 'task', task: first }, 'opus')).toBe(refusal)
    expect(refusalOf({ kind: 'tasks' }, { kind: 'no-definition', problems: [] })).toBe(refusal)
  })
})
