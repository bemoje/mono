import { describe } from 'vitest'
import { it } from 'vitest'
import { stepOfRole } from '../pieces/stepOrder'
import { stepRefusal } from '../pieces/stepOrder'

describe(stepOfRole.name, () => {
  it.todo('should read task-N, tasks-N-M, review and tests as steps, and any other role as none')
})

describe(stepRefusal.name, () => {
  it.todo('should let the step through that is the stage now, a task only on the model its plan gives')
  it.todo('should refuse a step of a piece with no definition, and say its problems')
  it.todo(
    'should refuse a task out of order: before the one ahead, done already, not of its definition, or while its plan waits for the owner'
  )
  it.todo(
    'should refuse a review that is not defined or not yet due, and the tests before the stages ahead of them'
  )
  it.todo('should refuse tasks-N-M: one task a sub agent')
})
