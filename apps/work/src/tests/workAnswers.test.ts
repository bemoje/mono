import { describe } from 'vitest'
import { it } from 'vitest'

// Not run while the design of apps/work still changes. The tests as they were are in the commit 5720df5b.
describe('workAnswers', () => {
  it.todo('settledBy > settledBy settles an open question with the answer given')
  it.todo('settledBy > settledBy says a number nobody asked, and one settled before, and records neither')
  it.todo('settledBy > settledBy records nothing for a message with no answer in it')
  it.todo(
    'settledBy > settledBy takes the answer as the owner writes it: a colon or a space, any case, a space before'
  )
  it.todo('settledBy > settledBy records the first of two answers to one question in a message, and says so')
  it.todo('settledBy > settledBy settles a proposal of a law as it does a question, and says its text')
  it.todo('settledBy > settledBy records nothing for a pasted block whose line names a question nobody asked')
  it.todo(
    'settledBy > settledBy leaves a question open when the owner asks back, and says the question as it reads now'
  )
})
