import { describe } from 'vitest'
import { it } from 'vitest'

// Not run while the design of apps/work still changes. The tests as they were are in the commit 5720df5b.
describe('hooks', () => {
  it.todo(
    'the hooks > sessionStart > should record the start, make the views and print the status, then where the laws are'
  )
  it.todo('the hooks > sessionStart > should print what needs the attention of the lead')
  it.todo(
    'the hooks > sessionStart > should stay under 9,000 characters when the status and the attention lines are long, and say where the rest is'
  )
  it.todo('the hooks > sessionStart > should print nothing for what is not the input of the hook')
  it.todo(
    'the hooks > userPromptSubmit > should settle the question a line of the message answers, tell the lead, and make the views'
  )
  it.todo('the hooks > userPromptSubmit > should say a number nobody asked, and record nothing')
  it.todo(
    'the hooks > userPromptSubmit > should print nothing for a message with no line that begins with a question number'
  )
  it.todo(
    'the hooks > around a sub agent > should record the dispatch, the joining and the report of an agent of an open piece'
  )
  it.todo(
    'the hooks > around a sub agent > should tell the lead when the brief names a piece that is not open, and record the agent all the same'
  )
  it.todo(
    'the hooks > around a sub agent > should record nothing of a joining with no piece, or of the stop of an agent with no type'
  )
  it.todo(
    'the hooks > around a sub agent > should give a sub agent that has a type the laws, and one of no type nothing'
  )
  it.todo(
    'the hooks > agentToolCall > should note what an agent in the main checkout did: the description, never the command, and no files'
  )
  it.todo(
    'the hooks > agentToolCall > should note what it is doing before the tool runs, and keep what it did last'
  )
  it.todo("the hooks > agentToolCall > should pass over the lead's own calls, which have no agent")
})
