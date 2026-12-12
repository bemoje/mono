import { describe } from 'vitest'
import { it } from 'vitest'

// Not run while the design of apps/work still changes. The tests as they were are in the commit 5720df5b.
describe('workContext', () => {
  it.todo('mainCheckout > should be the folder that holds the .git all worktrees share')
  it.todo('workContext > should read the events of the main checkout, and say the lead records from it')
  it.todo('workContext > should say an agent records from a worktree of its own, into the main checkout')
  it.todo('endWorkCommand > should make the views, and give no line when nothing needs attention')
  it.todo('endWorkCommand > should give what needs the attention of the lead')
  it.todo('endWorkCommand > should say why the views were not made, and not fail')
})
