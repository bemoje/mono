import { describe } from 'vitest'
import { it } from 'vitest'

describe('rowsOf', () => {
  it.todo(
    'rowsOf > should list Needs you by what holds work up first: holds up, decide, you do, in doubt, broken, new law'
  )
  it.todo('rowsOf > should list a thing put off dim, and count it as none that needs the owner')
  it.todo('rowsOf > should list an agent that has not reported, quiet when its last sign is older than quietMs')
  it.todo('rowsOf > should list the open pieces with their tasks done of all, and none that is closed')
  it.todo(
    'rowsOf > should list Up next from the order lines that no plan holds, numbered by their place in the order'
  )
  it.todo('rowsOf > should give each row the name the address and the aria ids go by')
})

describe('goneWords', () => {
  it.todo('goneWords > should say when, by whom and how a question was settled')
  it.todo('goneWords > should say that an agent reported, a piece closed, a line left the order')
})

describe('lastAnswered, lastReported', () => {
  it.todo('lastAnswered > should name the last question the owner answered and when')
  it.todo('lastReported > should name the agent that reported last, with its piece')
})
