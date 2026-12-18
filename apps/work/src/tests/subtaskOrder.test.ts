import type { WorkDefinition } from '../works/workDefinition'
import type { WorkStage } from '../works/workStage'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { subtaskOfRole } from '../works/subtaskOrder'
import { subtaskRefusal } from '../works/subtaskOrder'

const WORK = 'w-1-a-work'

const first = { n: 1, title: 'One', model: 'opus' } as const
const second = { n: 2, title: 'Two', model: 'sonnet', split: 'scope' } as const
const definition: WorkDefinition = { claudeReview: false, ownerReview: false, subtasks: [first, second] }

/** The refusal of a subtask of the work at `stage`, asked on `model`. */
function refusalOf(
  subtask: NonNullable<ReturnType<typeof subtaskOfRole>>,
  stage: WorkStage,
  model?: string,
  of: WorkDefinition = definition
) {
  return subtaskRefusal(subtask, model ? { model } : {}, { handle: WORK, stage, definition: of })
}

describe(subtaskOfRole.name, () => {
  it('should read task-N, tasks-N-M, review and tests as subtasks, and any other role as none', () => {
    expect(subtaskOfRole('task-1')).toEqual({ kind: 'subtask', n: 1 })
    expect(subtaskOfRole('task-12')).toEqual({ kind: 'subtask', n: 12 })
    expect(subtaskOfRole('tasks-1-2')).toEqual({ kind: 'subtasks' })
    expect(subtaskOfRole('review')).toEqual({ kind: 'review' })
    expect(subtaskOfRole('tests')).toEqual({ kind: 'tests' })
    for (const role of ['', 'reader', 'task', 'task-', 'task-1-2', 'tasks-1', 'Review', 'design']) {
      expect(subtaskOfRole(role), role).toBeUndefined()
    }
  })
})

describe(subtaskRefusal.name, () => {
  it('should let the subtask through that is the stage now, a subtask only on the model its plan gives', () => {
    expect(refusalOf({ kind: 'subtask', n: 1 }, { kind: 'subtask', subtask: first }, 'opus')).toBeUndefined()
    expect(
      refusalOf({ kind: 'review' }, { kind: 'review' }, undefined, { ...definition, claudeReview: true })
    ).toBe(undefined)
    expect(refusalOf({ kind: 'tests' }, { kind: 'tests' })).toBeUndefined()
    expect(refusalOf({ kind: 'subtask', n: 1 }, { kind: 'subtask', subtask: first }, 'sonnet')).toBe(
      `subtask 1 of ${WORK} runs on opus, as its plan says, not sonnet: pass model "opus"`
    )
    expect(refusalOf({ kind: 'subtask', n: 1 }, { kind: 'subtask', subtask: first })).toContain('not the default')
  })

  it('should refuse a subtask of a work with no definition, and say its problems', () => {
    const stage: WorkStage = { kind: 'no-definition', problems: ['no subtask', 'review says maybe'] }
    expect(refusalOf({ kind: 'subtask', n: 1 }, stage, 'opus')).toBe(
      `${WORK} has no definition (no subtask; review says maybe): write the head of its plan first`
    )
  })

  it('should refuse a subtask out of order: before the one ahead, done already, not of its definition, or while its plan waits for the owner', () => {
    const atFirst: WorkStage = { kind: 'subtask', subtask: first }
    const before = refusalOf({ kind: 'subtask', n: 2 }, atFirst, 'sonnet')
    expect(before).toContain(`${WORK} is not at task-2 now`)
    expect(before).toContain(`it owes subtask 1, One: a sub agent on opus whose brief begins Work: ${WORK}.task-1`)
    const atSecond: WorkStage = { kind: 'subtask', subtask: second }
    expect(refusalOf({ kind: 'subtask', n: 1 }, atSecond, 'opus')).toContain(`${WORK} is not at task-1 now`)
    expect(refusalOf({ kind: 'subtask', n: 3 }, atSecond, 'sonnet')).toContain('it has no subtask 3')
    const waiting: WorkStage = { kind: 'plan-approval', q: 4 }
    const whileWaiting = refusalOf({ kind: 'subtask', n: 1 }, waiting, 'opus')
    expect(whileWaiting).toContain(`${WORK} is not at task-1 now`)
    expect(whileWaiting).toContain('(Q4)')
  })

  it('should refuse a review that is not defined or not yet due, and the tests before the stages ahead of them', () => {
    const atTests: WorkStage = { kind: 'tests' }
    expect(refusalOf({ kind: 'review' }, atTests)).toContain('its definition has no Claude review')
    const reviewed = { ...definition, claudeReview: true }
    const notDue = refusalOf({ kind: 'review' }, { kind: 'subtask', subtask: second }, undefined, reviewed)
    expect(notDue).toContain(`${WORK} is not at review now`)
    expect(notDue).toContain('it owes subtask 2')
    expect(refusalOf({ kind: 'tests' }, { kind: 'review' }, undefined, reviewed)).toContain(
      `${WORK} is not at tests now`
    )
    expect(refusalOf({ kind: 'tests' }, { kind: 'owner-review', q: 3 })).toContain("the owner's review (Q3)")
    expect(refusalOf({ kind: 'tests' }, { kind: 'closed' })).toContain('nothing: it is closed')
  })

  it('should refuse tasks-N-M: one subtask a sub agent', () => {
    const refusal = `a sub agent does one subtask: its brief begins Work: ${WORK}.task-N`
    expect(refusalOf({ kind: 'subtasks' }, { kind: 'subtask', subtask: first }, 'opus')).toBe(refusal)
    expect(refusalOf({ kind: 'subtasks' }, { kind: 'no-definition', problems: [] })).toBe(refusal)
  })
})
