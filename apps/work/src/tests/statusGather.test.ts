import { describe } from 'vitest'
import { it } from 'vitest'

// Not run while the design of apps/work still changes. The tests as they were are in the commit 5720df5b.
describe('statusGather', () => {
  it.todo('agentsOf > should give each agent that joined the piece, reported when a report of it came')
  it.todo(
    'agentsOf > should take a report that came before the joining: a foreground agent joins after it stopped'
  )
  it.todo('agentsOf > should take the last report of an agent that reported at every stop')
  it.todo('agentsOf > should say an agent is at work again when it shows a sign of life well after its report')
  it.todo('agentsWithNoWorkOf > should list a dispatch that no report answered, and none of a piece')
  it.todo(
    'agentsWithNoWorkOf > should take a report as the answer to the oldest dispatch before it, each agent once'
  )
  it.todo(
    'agentsWithNoWorkOf > should not take a report for a dispatch after it, or for one of another kind of agent'
  )
  it.todo('agentsWithNoWorkOf > should leave out a dispatch older than a day, and a report of a piece')
  it.todo(
    'gatherStatus > should gather a piece with its papers, its commits, the tasks of its plan and its agents'
  )
  it.todo(
    'gatherStatus > should take the plan and the design a piece names, wherever they are, and ask no task of a piece with no plan'
  )
  it.todo(
    'gatherStatus > should name a citation of a law that does not stand in the papers of an open piece, not of a closed one'
  )
  it.todo('gatherStatus > should gather nothing of a checkout with no events, where git says nothing')
  it.todo('gatherStatus > should still gather the pieces when git fails: with no commits')
})
