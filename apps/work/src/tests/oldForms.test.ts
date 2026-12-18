import { describe } from 'vitest'
import { eventInNewForm } from '../works/oldForms'
import { it } from 'vitest'
import { oldRoleSubtask } from '../works/oldForms'
import { oldSubtaskLineOf } from '../works/oldForms'
import { readOldDefinition } from '../works/oldForms'
import { withOldStepsNumbered } from '../works/oldForms'

describe(readOldDefinition.name, () => {
  it.skip('should read an old plan head as builds, review, owner review, tests and a prepush gate')
  it.skip("should keep only a work's own builds of an old work-opened's tasks")
})

describe(eventInNewForm.name, () => {
  it.skip('should read a task-done event as subtask-done')
  it.skip("should read a commit-placed's task as its subtask, and a plan's approval question as a plain question")
})

describe(oldSubtaskLineOf.name, () => {
  it.skip("should read the Task lines of a work's commit as its subtasks")
})

describe(withOldStepsNumbered.name, () => {
  it.skip('should number Task: review and Task: tests, and a subtask-done of a step, by the definition')
})

describe(oldRoleSubtask.name, () => {
  it.skip('should read task-N, review and tests roles as subtasks')
})
