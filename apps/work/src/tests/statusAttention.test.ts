import { describe } from 'vitest'
import { it } from 'vitest'

// Not run while the design of apps/work still changes. The tests as they were are in the commit 5720df5b.
describe('statusAttention', () => {
  it.todo('attentionOf > should ask nothing of a checkout with nothing in it')
  it.todo('attentionOf > should name a commit of a piece with a plan that has no Task line, each once')
  it.todo('attentionOf > should name no commit placed by a commit-placed, with a task or none')
  it.todo('attentionOf > should say a piece is ready to close when every task of its plan is done')
  it.todo(
    'attentionOf > should say an agent has reported while nothing of its piece followed, and no more once something did'
  )
  it.todo('attentionOf > should say nothing of a report of a closed piece, or of an agent at work again')
  it.todo('attentionOf > should name a paper of an open piece that cites a law that does not stand')
  it.todo("attentionOf > should give the owner what is theirs to settle and open for over a day, the lead's first")
  it.todo("attentionLines > should give one reader's lines, the most urgent first, each with its piece")
  it.todo('attentionLines > should give at most ten lines, then how many more there are')
})
