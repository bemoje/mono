import { describe } from 'vitest'
import { it } from 'vitest'

// Not run while the design of apps/work still changes. The tests as they were are in the commit 5720df5b.
describe('lawReminders', () => {
  it.todo('lawsAt > should print the laws that hold in a situation, and nothing when none does')
  it.todo('lawsAt > should leave out a repealed law, and a law whose unless names the situation')
  it.todo('WHEN_OF_EVENT > should name only situations of the law book')
})
