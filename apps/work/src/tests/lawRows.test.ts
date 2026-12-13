import { describe } from 'vitest'
import { it } from 'vitest'

describe('lawRows', () => {
  it.todo('lawRows > should put a law in doubt or broken first, then the standing laws by number')
  it.todo(
    'lawRows > should give each open proposal a row of its own after the standing laws, named by its question'
  )
  it.todo('lawRows > should label a proposal of a new law with the number a law made now gets')
  it.todo('lawRows > should say irreversible in the error tone and the other severities quiet')
  it.todo('lawRows > should write the day made without the year when it is this year')
  it.todo('lawRows > should keep a repealed law dim, and out of the standing chip')
  it.todo('lawRows > should keep the same row names when the facts come again, so the selection stays')
  it.todo('nextNumberOf > should be one above the highest number, a repealed law counting')
  it.todo('proposalNameOf > should be the question number, or the id of a proposal that has none')
})
