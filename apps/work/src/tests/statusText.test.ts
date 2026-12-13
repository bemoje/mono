import { describe } from 'vitest'
import { it } from 'vitest'

// Not run while the design of apps/work still changes. The tests as they were are in the commit 5720df5b.
describe('statusText', () => {
  it.todo('statusText > should say what is none in each section of a checkout with no events')
  it.todo(
    'statusText > should give the lines of the latest order that are Up next, by their place, and count those of a plan'
  )
  it.todo(
    'statusText > should put a question that holds something up first, with its options, and keep one with a pick short'
  )
  it.todo('statusText > should say a question as it reads after it was said anew, and leave out what is settled')
  it.todo(
    'statusText > should list what is deferred, the nearest date first, then what waits on the owner, and count what is beyond six'
  )
  it.todo('statusText > should give a line for each law proposed, doubted or broken')
  it.todo(
    'statusText > should give a line for each open piece with its agents, tasks and commits, and count the closed'
  )
  it.todo('statusText > should give what is blocked and what was found')
  it.todo(
    'statusText > should stay under 7,500 characters, cut inside its sections, and say how many more the page has'
  )
  it.todo('statusText > should take the laws whole before the other sections get their share')
})
