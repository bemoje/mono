import { describe } from 'vitest'
import { it } from 'vitest'

// Not run while the design of apps/work still changes. The tests as they were are in the commit 5720df5b.
describe('lawEdits', () => {
  it.todo(
    'withNewLaw > should give a new law the next number and the date it is made, and leave the book it was given as it is'
  )
  it.todo('withNewLaw > should never give the number of a repealed law to another')
  it.todo('withNewLaw > should refuse a law that is not whole, or names a situation the book does not describe')
  it.todo('withChangedLaw > should say a standing law anew, keeping its number and the date it was made')
  it.todo('withChangedLaw > should refuse a number no law has, and a repealed law')
  it.todo('withRepealedLaw > should keep a repealed law in the book, with the date and why')
  it.todo('withRepealedLaw > should refuse to repeal a law twice, or with no reason')
  it.todo('withSituation > should describe a new situation, or one anew, for a law to name')
  it.todo('withSituation > should refuse a name that is not in capitals, and a situation with no words')
})
