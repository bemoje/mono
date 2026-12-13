import { describe } from 'vitest'
import { it } from 'vitest'

describe('taskRows', () => {
  it.todo('taskRows > should give each task of the plan its own row, even when the plan joins them')
  it.todo('taskRows > should say a task done, now, to do or waiting on the questions that hold it up')
  it.todo('taskRows > should name the commit that carries a task and when, or "no commit" for a task-done event')
  it.todo('taskRows > should show a task not begun dim, and one that waits on a question not')
})

describe('storyRows', () => {
  it.todo(
    'storyRows > should list events, commits and agent runs newest first, in one stable order when two share a second'
  )
  it.todo(
    'storyRows > should show a commit that carries a task once, with its task named, and the task row names it'
  )
  it.todo('storyRows > should show a commit with no task of a piece with a plan as a dim row')
  it.todo(
    "storyRows > should make one row of an agent's dispatch, join and report, and a sent row of a dispatch no agent joined"
  )
  it.todo(
    'storyRows > should put an agent at work first, then what is for Claude as dim rows, then the rest by time'
  )
  it.todo('storyRows > should show blocked and found events of the piece, dim while they are open')
  it.todo('storyRows > should leave out the events another row says: commit-placed, settled, session-started')
  it.todo(
    "storyRows > should name a question open, or how it was settled, and a decision as the owner's or Claude's"
  )
  it.todo('storyRows > should keep the same row names when the facts come again, so the selection stays')
})
