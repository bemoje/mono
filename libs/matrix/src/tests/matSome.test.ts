import { describe } from 'vitest'
import { it } from 'vitest'
import { matSome } from '../matSome'

describe(matSome.name, () => {
  it.todo('should be true when the predicate holds for one value, and stop there')
  it.todo('should be false when it holds for none')
  it.todo('should give the predicate value, row and col')
  it.todo('should not change the matrix it is given')
})
