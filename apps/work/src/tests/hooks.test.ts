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
    'the hooks > userPromptSubmit > should tell the session what the owner did on the site since it was last told, one line each, and once'
  )
  it.todo(
    'the hooks > userPromptSubmit > should tell a session of nothing the owner did before the session started'
  )
  it.todo('the hooks > userPromptSubmit > should tell each session on its own')
  it.todo(
    'the hooks > userPromptSubmit > should not tell as a site action what the hook itself settled from a typed line'
  )
  it.todo(
    'the hooks > userPromptSubmit > should print nothing when the owner did nothing new and no line is an answer'
  )
  it.todo('the hooks > userPromptSubmit > should end quietly when the prompt has no session id')
  it.todo('the hooks > sessionStart > should mark the session as told up to the newest event')
  it.todo(
    'the hooks > ownerOnSite > should say an answer by its question, a piece by its handle, a recorded event by its type and text'
  )
  it.todo('the hooks > ownerOnSite > should say at most 20 lines and how many more there are')
  it.todo(
    'the hooks > around a sub agent > should record the dispatch, the joining and the report of an agent of an open piece'
  )
  it.todo(
    'the hooks > around a sub agent > should tell the lead when the brief names a piece that is not open, and record the agent all the same'
  )
  it.todo(
    'the hooks > around a sub agent > should record the joining of an agent with no piece, and nothing of the stop of an agent with no type'
  )
  it.todo(
    'the hooks > around a sub agent > should keep the brief when the agent joins and its whole report when it stops, either first'
  )
  it.todo(
    'the hooks > around a sub agent > should give a sub agent that has a type the laws, and one of no type nothing'
  )
  it.todo(
    'the hooks > agentToolCall > should note what an agent in the main checkout did: the description, never the command, and the files it wrote'
  )
  it.todo(
    'the hooks > agentToolCall > should note what it is doing before the tool runs, and keep what it did last'
  )
  it.todo("the hooks > agentToolCall > should pass over the lead's own calls, which have no agent")
  it.todo(
    'the hooks > agentToolCall > should take the worktree of the file a writing tool wrote, not the session folder'
  )
  it.todo(
    'the hooks > agentToolCall > should take the worktree a shell command begins by cd-ing to, a Git Bash path too'
  )
  it.todo(
    'the hooks > agentToolCall > should keep a worktree once seen, for a call that shows none or the main checkout'
  )
  it.todo(
    'the hooks > agentToolCall > should not move an agent for a file it reads, or a folder of another repository'
  )
  it.todo(
    'the hooks > agentToolCall > should begin anew at the head of a worktree an agent of the main checkout moves to'
  )
})
