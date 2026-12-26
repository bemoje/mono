import { describe } from 'vitest'
import { it } from 'vitest'
import { matEvery } from '../matEvery'

describe(matEvery.name, () => {
  it.todo('should be true when the predicate holds for every value')
  it.todo('should be false when it does not for one, and stop there')
  it.todo('should give the predicate value, row and col')
  it.todo('should not change the matrix it is given')
})
