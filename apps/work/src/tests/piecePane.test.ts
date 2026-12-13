import { describe } from 'vitest'
import { it } from 'vitest'

describe('piecePane', () => {
  it.todo(
    'useLoaded > should say loading, then the value, and then nothing of an answer that came after a newer load'
  )
  it.todo('useLoaded > should give up the fetch when the component goes away')
  it.todo('useLoaded > should say the server did not answer after 10 s')
  it.todo('AgentPane > should say what it does now and did last, and tick its last sign with the clock')
  it.todo('AgentPane > should say how long a quiet agent has been quiet')
  it.todo('AgentPane > should say that a command whose changes are not listed was run, not that it has no files')
  it.todo('AgentPane > should name its worktree relative to the repository, never an absolute path')
  it.todo('AgentPane > should fetch its brief and report on Enter only, once, and show them as text')
  it.todo('AgentPane > should say no brief or report is kept for an agent that has none')
  it.todo('AgentPane > should show nothing of an answer that came after the row changed')
  it.todo('PaperPane > should fetch the paper when shown and again when its size changed')
  it.todo('PaperPane > should say the paper could not be read, and why')
  it.todo(
    'PaperPane > should copy the path as the data gives it, and say in the status bar when the browser refuses'
  )
  it.todo(
    'PaperText > should send a reference to its place and open a web link in a new tab, never leaving the console'
  )
  it.todo('PieceThingPane > should show a task with its steps, its commits and what it waits on')
  it.todo('PieceThingPane > should show a commit with its task, its files and its address on GitHub')
  it.todo('PieceThingPane > should show an event by its own fields, and a dispatch no agent has joined')
})
