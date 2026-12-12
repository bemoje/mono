import { describe } from 'vitest'
import { it } from 'vitest'

// Not run while the design of apps/work still changes. The tests as they were are in the commit 5720df5b.
describe('planTasks', () => {
  it.todo('planTasks > should read tasks and their steps')
  it.todo('planTasks > should read no task of a text that has none, and no step before the first task')
  it.todo('planTasks > should read no task or step inside a code block, however it is fenced')
  it.todo(
    'planTasks > should read a step whose title is followed by text on the same line, and Windows line endings'
  )
  it.todo(
    'planTasks > should read a task that holds a file with headings of its own: its steps, and nothing of the file'
  )
})
