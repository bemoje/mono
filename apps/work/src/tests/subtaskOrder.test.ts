import type { DefinedSubtask } from '../works/workDefinition'
import type { WorkDefinition } from '../works/workDefinition'
import type { WorkStage } from '../works/workStage'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { subtaskOfRole } from '../works/subtaskOrder'
import { subtaskRefusal } from '../works/subtaskOrder'

const WORK = 'w-1-a-work'

const first: DefinedSubtask = { n: 1, title: 'One', kind: 'build', model: 'opus' }
const second: DefinedSubtask = { n: 2, title: 'Two', kind: 'review', model: 'sonnet' }
const definition: WorkDefinition = { subtasks: [first, second] }

/** The refusal of what a role names of the work at `stage`, asked on `model`. */
function refusalOf(subtask: NonNullable<ReturnType<typeof subtaskOfRole>>, stage: WorkStage, model?: string) {
  return subtaskRefusal(subtask, model ? { model } : {}, { handle: WORK, stage, definition })
}

describe(subtaskOfRole.name, () => {
  it('should read subtask-N and plan, and any other role but an old one as none', () => {
    expect(subtaskOfRole('subtask-1', definition)).toEqual({ kind: 'subtask', n: 1 })
    expect(subtaskOfRole('subtask-12', definition)).toEqual({ kind: 'subtask', n: 12 })
    expect(subtaskOfRole('plan', definition)).toEqual({ kind: 'plan' })
    for (const role of ['', 'reader', 'subtask', 'subtask-', 'subtask-1-2', 'Plan', 'design']) {
      expect(subtaskOfRole(role, definition), role).toBeUndefined()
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

  it.todo('should refuse the first build until the plan is there')
  it.todo('should refuse a subtask out of order or on another model')
  it.todo('should never refuse the plan, and always refuse a sub agent for an owner review or a gate')
})
