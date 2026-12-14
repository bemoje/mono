import { describe } from 'vitest'
import { it } from 'vitest'
import { stepOfRole } from '../pieces/stepOrder'
import { stepRefusal } from '../pieces/stepOrder'

describe(stepOfRole.name, () => {
  it.todo('should read task-N, tasks-N-M, review and tests as steps, and any other role as none')
})

describe(stepRefusal.name, () => {
  it.todo('should let the step through that is the stage now, a task on the model its plan gives')
  it.todo('should refuse a step of a piece with no definition, and say its problems')
  it.todo('should refuse task-2 before task 1 is done, and a task that is done already')
  it.todo('should refuse a task the plan does not have')
  it.todo('should refuse a task on another model than its plan gives, and one with no model given')
  it.todo('should refuse a review when no Claude review is defined, and before the last task is done')
  it.todo('should refuse the tests before the stages ahead of them, the owner review among them')
  it.todo('should refuse any step while the plan of four tasks waits for the owner')
  it.todo('should refuse tasks-N-M: one task a sub agent')
  it.todo('should say in each refusal what is owed instead')
})
