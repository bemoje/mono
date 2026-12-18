import { describe } from 'vitest'
import { eventInNewForm } from '../works/oldForms'
import { it } from 'vitest'
import { oldRoleSubtask } from '../works/oldForms'
import { oldSubtaskLineOf } from '../works/oldForms'
import { readOldDefinition } from '../works/oldForms'
import { withOldStepsNumbered } from '../works/oldForms'

describe(readOldDefinition.name, () => {
  it.todo('should read an old plan head as builds, review, owner review, tests and a prepush gate')
  it.todo("should keep only a work's own builds of an old work-opened's tasks")
})

describe(eventInNewForm.name, () => {
  it.todo('should read a task-done event as subtask-done')
  it.todo("should read a commit-placed's task as its subtask, and a plan's approval question as a plain question")
})

describe(oldSubtaskLineOf.name, () => {
  it.todo("should read the Task lines of a work's commit as its subtasks")
})

describe(withOldStepsNumbered.name, () => {
  it.todo('should number Task: review and Task: tests, and a subtask-done of a step, by the definition')
})

describe(oldRoleSubtask.name, () => {
  it.todo('should read task-N, review and tests roles as subtasks')
})
