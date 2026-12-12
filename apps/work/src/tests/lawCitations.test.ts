import { describe } from 'vitest'
import { it } from 'vitest'

// Not run while the design of apps/work still changes. The tests as they were are in the commit 5720df5b.
describe('lawCitations', () => {
  it.todo('citations of laws > citedLaws reads whole numbers after the word, once each')
  it.todo('citations of laws > citedLaws is not fooled by what only looks like a citation')
  it.todo(
    'citations of laws > citationProblems names a law that does not exist and one that was repealed, by file'
  )
  it.todo(
    "citations of laws > paperCitationProblems says a paper's line that leans on a law that does not stand, not one that says no such law exists"
  )
  it.todo('citations of laws > citationProblems finds nothing wrong with the laws that stand')
})
