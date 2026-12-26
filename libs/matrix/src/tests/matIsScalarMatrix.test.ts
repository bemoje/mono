import { describe } from 'vitest'
import { it } from 'vitest'
import { matIsScalarMatrix } from '../matIsScalarMatrix'

describe(matIsScalarMatrix.name, () => {
  it.todo('should be true for one value on the diagonal and zeros elsewhere: one by one, identity, all zeros')
  it.todo('should be false for a value off the diagonal that is not zero, as in [[2, 5], [7, 2]]')
  it.todo('should be false for diagonal values that differ')
  it.todo('should be false for a matrix that is not square')
  it.todo('should not change the matrix it is given')
})
