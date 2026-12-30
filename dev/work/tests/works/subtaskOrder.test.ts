import type { DefinedSubtask } from '../../src/works/workDefinition'
import type { WorkDefinition } from '../../src/works/workDefinition'
import type { WorkStage } from '../../src/works/workStage'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { subtaskOfRole } from '../../src/works/subtaskOrder'
import { subtaskRefusal } from '../../src/works/subtaskOrder'

const WORK = 'w-1-a-work'

const first: DefinedSubtask = { n: 1, title: 'One', kind: 'build', model: 'opus' }
const second: DefinedSubtask = { n: 2, title: 'Two', kind: 'review', model: 'sonnet' }
const definition: WorkDefinition = { subtasks: [first, second] }

/** The refusal of what a role names of the work at `stage`, asked on `model`. */
function refusalOf(subtask: NonNullable<ReturnType<typeof subtaskOfRole>>, stage: WorkStage, model?: string) {
  return subtaskRefusal(subtask, model ? { model } : {}, { handle: WORK, stage, definition })
}

describe(subtaskOfRole.name, () => {
  it('should read subtask-N, plan and several subtasks, and any other role as none', () => {
    expect(subtaskOfRole('subtask-1')).toEqual({ kind: 'subtask', n: 1 })
    expect(subtaskOfRole('subtask-12')).toEqual({ kind: 'subtask', n: 12 })
    expect(subtaskOfRole('plan')).toEqual({ kind: 'plan' })
    expect(subtaskOfRole('subtasks-1-2')).toEqual({ kind: 'several' })
    expect(subtaskOfRole('subtasks-1-2-12')).toEqual({ kind: 'several' })
    for (const role of ['', 'reader', 'subtask', 'subtask-', 'subtask-1-2', 'subtasks-1', 'Plan', 'design']) {
      expect(subtaskOfRole(role), role).toBeUndefined()
    }
  })
})

describe(subtaskRefusal.name, () => {
  it('should let the subtask through that is the stage now, only on the model its definition gives', () => {
    expect(refusalOf({ kind: 'subtask', n: 1 }, { kind: 'subtask', subtask: first }, 'opus')).toBeUndefined()
    expect(refusalOf({ kind: 'subtask', n: 1 }, { kind: 'subtask', subtask: first }, 'sonnet')).toBe(
      `subtask 1 of ${WORK} runs on opus, as its definition says, not sonnet: pass model "opus"`
    )
    expect(refusalOf({ kind: 'subtask', n: 1 }, { kind: 'subtask', subtask: first })).toContain('not the default')
  })

  it('should refuse a subtask of a work with no definition, and say its problems', () => {
    const stage: WorkStage = { kind: 'no-definition', problems: ['no subtask', 'no gate'] }
    expect(refusalOf({ kind: 'subtask', n: 1 }, stage, 'opus')).toBe(
      `${WORK} has no definition (no subtask; no gate): its spec gives it`
    )
  })

  it('should refuse several subtasks: one subtask a sub agent', () => {
    const refusal = `a sub agent does one subtask: its brief begins Work: ${WORK}.subtask-N`
    expect(refusalOf({ kind: 'several' }, { kind: 'subtask', subtask: first }, 'opus')).toBe(refusal)
  })

  it('should refuse the first build until the plan is there', () => {
    const build = { kind: 'subtask', n: 1 } as const
    expect(refusalOf(build, { kind: 'plan' }, 'opus')).toContain('is not at subtask 1 now: it owes a plan')
    expect(refusalOf(build, { kind: 'subtask', subtask: first }, 'opus')).toBeUndefined()
  })

  it('should never refuse the plan, and always refuse a sub agent for an owner review or a gate', () => {
    const ownerReview: DefinedSubtask = { n: 3, title: 'Three', kind: 'owner-review' }
    const gate: DefinedSubtask = { n: 4, title: 'Four', kind: 'gate', gate: 'prepush' }
    const work = { handle: WORK, definition: { subtasks: [first, second, ownerReview, gate] } }
    for (const stage of [
      { kind: 'plan' },
      { kind: 'subtask', subtask: ownerReview },
      { kind: 'closed' },
    ] as const) {
      expect(subtaskRefusal({ kind: 'plan' }, {}, { ...work, stage })).toBeUndefined()
    }
    for (const subtask of [ownerReview, gate]) {
      const stage: WorkStage = { kind: 'subtask', subtask }
      expect(subtaskRefusal({ kind: 'subtask', n: subtask.n }, { model: 'opus' }, { ...work, stage })).toContain(
        `subtask ${subtask.n} of ${WORK} is done by no sub agent`
      )
    }
  })
})
