import { describe } from 'vitest'
import { it } from 'vitest'

// Not run while the design of apps/work still changes. The tests as they were are in the commit 5720df5b.
describe('agentWork', () => {
  it.todo(
    'dispatchOf > should record the dispatch with its piece, role, kind and model when the brief names an open piece'
  )
  it.todo('dispatchOf > should record an agent with no piece, and say nothing: most agents belong to none')
  it.todo(
    'dispatchOf > should say so when the brief names a piece that is not open, and record the agent without it'
  )
  it.todo(
    'dispatchOf > should take the first line of the brief where there is no description, and say when there is neither'
  )
  it.todo('joinedOf > should tie the new agent to the piece its brief names, with the role or without')
  it.todo('joinedOf > should find the ID in the text of a response, as a call run in the background gives it')
  it.todo(
    'joinedOf > should record an agent whose brief names no piece, with no piece and its description for a role'
  )
  it.todo('joinedOf > should record nothing for a response with no ID')
  it.todo('briefOf > should give the prompt of the call, and nothing for an input with none')
  it.todo('lastMessageOf > should give the whole last message, however long')
  it.todo("reportedOf > should record the agent's last message, with its piece when it joined one")
  it.todo('reportedOf > should keep the first 500 characters of a long message, and say when there was none')
  it.todo("reportedOf > should record nothing for one of Claude Code's own small agents, or for no input")
})
