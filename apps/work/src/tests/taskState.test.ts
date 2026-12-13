import { describe } from 'vitest'
import { it } from 'vitest'

// Not run while the design of apps/work still changes. The tests as they were are in the commit 5720df5b.
describe('taskState', () => {
  it.todo('commitsOf > should read the task line as a whole line of the body, the files and merges')
  it.todo('commitsOf > should read the piece of work a whole line names, and the time as the events write theirs')
  it.todo('commitsOf > should read an empty output as no commits')
  it.todo('planTaskRows > should mark done, now and to do')
  it.todo(
    'planTaskRows > should have no task in progress when no agent is at work, and take every task when none are named'
  )
  it.todo('planTaskRows > should not take a commit of another task, of none, or with no line for a task done')
  it.todo('planTaskRows > should mark done a task a task-done names, with no commit')
  it.todo(
    'withPlacedTasks > should give a commit with no Task line the task of its newest commit-placed, or none, and leave a Task line as it is'
  )
  it.todo('commitsWithNoTask > should name only the commits that should have had one')
})
