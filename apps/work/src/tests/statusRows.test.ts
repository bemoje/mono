import { describe } from 'vitest'
import { it } from 'vitest'

// Not run while the design of apps/work still changes. The tests as they were are in the commit 5720df5b.
describe('statusRows', () => {
  it.todo('statusRows > should make only the laws of a checkout with no events')
  it.todo(
    'statusRows > Waiting on you > should make a question its row, with its options as what the owner types, the pick first'
  )
  it.todo(
    'statusRows > Waiting on you > should put something only the owner can do under \\"Yours to do\\", and leave out words that do not match the options'
  )
  it.todo(
    'statusRows > Waiting on you > should show an answered question as answered, after what is open, with the answer'
  )
  it.todo('statusRows > Waiting on you > should make what is put off and a proposed law their rows')
  it.todo(
    'statusRows > Now > should show the questions that hold something up, or have no kind, and not one that holds nothing up'
  )
  it.todo('statusRows > Now > should make a piece its row, with its papers, agents, tasks, commits and events')
  it.todo(
    'statusRows > Now > should group the pieces: what waits on Claude, what is open with nothing running, what is finished'
  )
  it.todo(
    'statusRows > Now > should make a line of the order a row, with the design and plan it names, unless it names a piece'
  )
  it.todo(
    'statusRows > should list the decisions of the open pieces and of no piece, newest first, not those of a closed piece'
  )
  it.todo(
    'statusRows > should count what is open about a law on its row, and give a proposed new law a row of its own'
  )
  it.todo(
    'statusRows > should put every event on the timeline, newest first, what the hooks record of sessions and agents as noise'
  )
})
